<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreCustomerCaseRequest;
use App\Http\Requests\UpdateCustomerCaseRequest;
use App\Http\Resources\CustomerCaseResource;
use App\Models\CustomerCase;
use App\Models\Service;
use App\Models\SmsLog;
use App\Services\CaseFinalizationSmsService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schema;
use Throwable;

class CustomerCaseController extends Controller
{
  public function index(Request $request): JsonResponse
  {
    if (!Schema::hasTable('customer_cases')) {
      return response()->json([
        'success' => false,
        'message' => 'جدول پرونده‌ها در دیتابیس ساخته نشده است. ابتدا migrationهای Backend را اجرا کنید.',
        'data' => [],
        'meta' => [
          'currentPage' => 1,
          'lastPage' => 1,
          'perPage' => 30,
          'total' => 0,
        ],
      ], 503);
    }

    $search = trim((string) $request->query('search', ''));
    $customerId = (int) $request->query('customer_id', 0);
    $serviceId = (int) $request->query('service_id', 0);
    $status = trim((string) $request->query('status', ''));
    $paymentMethod = trim((string) $request->query('payment_method', ''));
    $limit = (int) $request->query('limit', 30);
    $limit = $limit > 0 ? min($limit, 100) : 30;

    /*
         * List view only loads relations it actually renders.
         * This keeps the endpoint light and avoids unrelated user/finalizer
         * relations from breaking the whole cases list.
         */
    $relations = [
      'customer:id,first_name,last_name,gender,mobile,phone,national_code,postal_code,address,company',
    ];

    if (Schema::hasTable('customer_case_service')) {
      $relations[] = 'services:id,name,is_active,personnel_id';
      $relations[] = 'services.personnel:id,full_name,phone,position';
    }

    $query = CustomerCase::query()
      ->with($relations)
      ->latest('id');

    if ($customerId > 0) {
      $query->where('customer_id', $customerId);
    }

    if ($serviceId > 0 && Schema::hasTable('customer_case_service')) {
      $query->whereHas('services', function ($serviceQuery) use ($serviceId) {
        $serviceQuery->where('services.id', $serviceId);
      });
    }

    if (in_array($status, [CustomerCase::STATUS_DRAFT, CustomerCase::STATUS_FINAL], true)) {
      $query->where('status', $status);
    }

    if (in_array($paymentMethod, ['cash', 'check', 'card_reader', 'bank_transfer', 'debt'], true)) {
      $query->where('payment_method', $paymentMethod);
    }

    if ($search !== '') {
      $query->where(function ($q) use ($search) {
        $q->where('case_number', 'like', "%{$search}%")
          ->orWhere('subscription_code', 'like', "%{$search}%")
          ->orWhere('caller_name', 'like', "%{$search}%")
          ->orWhere('mission_type', 'like', "%{$search}%")
          ->orWhere('shift', 'like', "%{$search}%")
          ->orWhere('admission_responsible', 'like', "%{$search}%")
          ->orWhere('national_code', 'like', "%{$search}%")
          ->orWhere('postal_code', 'like', "%{$search}%")
          ->orWhere('address', 'like', "%{$search}%")
          ->orWhere('vehicle', 'like', "%{$search}%")
          ->orWhere('driver_name', 'like', "%{$search}%")
          ->orWhere('doctor_name', 'like', "%{$search}%")
          ->orWhere('nurse_name', 'like', "%{$search}%")
          ->orWhere('mission_report', 'like', "%{$search}%")
          ->orWhere('equipment_materials', 'like', "%{$search}%")
          ->orWhere('doctor_recommendations', 'like', "%{$search}%")
          ->orWhereHas('customer', function ($customerQuery) use ($search) {
            $customerQuery
              ->where('first_name', 'like', "%{$search}%")
              ->orWhere('last_name', 'like', "%{$search}%")
              ->orWhereRaw(
                "CONCAT(COALESCE(first_name, ''), ' ', COALESCE(last_name, '')) like ?",
                ["%{$search}%"]
              )
              ->orWhere('mobile', 'like', "%{$search}%")
              ->orWhere('phone', 'like', "%{$search}%")
              ->orWhere('company', 'like', "%{$search}%");
          });

        if (Schema::hasTable('customer_case_service')) {
          $q->orWhereHas('services', function ($serviceQuery) use ($search) {
            $serviceQuery->where('services.name', 'like', "%{$search}%");
          });
        }
      });
    }

    $items = $query->paginate($limit);

    return response()->json([
      'success' => true,
      'message' => 'لیست پرونده‌ها با موفقیت دریافت شد.',
      'data' => CustomerCaseResource::collection($items->getCollection()),
      'meta' => [
        'currentPage' => $items->currentPage(),
        'lastPage' => $items->lastPage(),
        'perPage' => $items->perPage(),
        'total' => $items->total(),
      ],
    ]);
  }

  public function store(StoreCustomerCaseRequest $request, CaseFinalizationSmsService $finalizationSms): JsonResponse
  {
    $validated = $request->validated();
    $serviceIds = $this->normalizedServiceIds($validated['service_ids'] ?? []);
    $status = ($validated['status'] ?? CustomerCase::STATUS_DRAFT) === CustomerCase::STATUS_FINAL
      ? CustomerCase::STATUS_FINAL
      : CustomerCase::STATUS_DRAFT;
    $userId = $request->user()?->id;

    $customerCase = DB::transaction(function () use ($validated, $serviceIds, $status, $userId) {
      $attributes = $this->attributesFromValidated($validated);
      $attributes['status'] = $status;
      $attributes['created_by'] = $userId;
      $attributes['services_snapshot'] = $this->serviceSnapshot($serviceIds);

      if ($status === CustomerCase::STATUS_FINAL) {
        $attributes['finalized_by'] = $userId;
        $attributes['finalized_at'] = now();
      }

      $customerCase = CustomerCase::create($attributes);

      if (!$customerCase->case_number) {
        $customerCase->updateQuietly([
          'case_number' => $this->generateCaseNumber($customerCase->id),
        ]);
      }

      $customerCase->services()->sync($serviceIds);

      return $customerCase;
    });

    $customerCase->refresh();
    $this->loadCaseRelations($customerCase);
    $smsWarning = $customerCase->isFinal() ? $this->sendFinalizationSms($finalizationSms, $customerCase) : '';

    return response()->json([
      'success' => true,
      'message' => $customerCase->isFinal()
        ? 'پرونده با موفقیت به‌صورت نهایی ثبت شد.'
        : 'پرونده با موفقیت به‌صورت موقت ثبت شد.',
      'sms_warning' => $smsWarning ?: null,
      'data' => new CustomerCaseResource($customerCase),
    ], 201);
  }

  public function show(CustomerCase $customerCase): JsonResponse
  {
    $this->loadCaseRelations($customerCase);

    return response()->json([
      'success' => true,
      'message' => 'اطلاعات پرونده با موفقیت دریافت شد.',
      'data' => new CustomerCaseResource($customerCase),
    ]);
  }

  public function update(
    UpdateCustomerCaseRequest $request,
    CustomerCase $customerCase
  ): JsonResponse {
    if ($customerCase->isFinal()) {
      return $this->immutableResponse();
    }

    $validated = $request->validated();
    $serviceIds = $this->normalizedServiceIds($validated['service_ids'] ?? []);

    DB::transaction(function () use ($customerCase, $validated, $serviceIds) {
      $attributes = $this->attributesFromValidated($validated);
      foreach (['case_date', 'mission_date', 'mission_end_date'] as $dateField) {
        if (!array_key_exists($dateField, $validated)) {
          unset($attributes[$dateField]);
        }
      }

      if (empty($attributes['case_number'])) {
        $attributes['case_number'] = $customerCase->case_number;
      }

      $attributes['services_snapshot'] = $this->serviceSnapshot($serviceIds);

      $customerCase->update($attributes);
      $customerCase->services()->sync($serviceIds);
    });

    $customerCase = $customerCase->fresh();
    $this->loadCaseRelations($customerCase);

    return response()->json([
      'success' => true,
      'message' => 'پرونده موقت با موفقیت ویرایش شد.',
      'data' => new CustomerCaseResource($customerCase),
    ]);
  }

  public function finalize(Request $request, CustomerCase $customerCase, CaseFinalizationSmsService $finalizationSms): JsonResponse
  {
    if ($customerCase->isFinal()) {
      return response()->json([
        'success' => false,
        'message' => 'این پرونده قبلاً نهایی شده است.',
      ], 422);
    }

    $serviceIds = $customerCase->services()->pluck('services.id')->map(fn($id) => (int) $id)->all();

    DB::transaction(function () use ($customerCase, $request, $serviceIds) {
      $customerCase->update([
        'status' => CustomerCase::STATUS_FINAL,
        'services_snapshot' => $this->serviceSnapshot($serviceIds),
        'finalized_by' => $request->user()?->id,
        'finalized_at' => now(),
      ]);
    });

    $customerCase = $customerCase->fresh();
    $this->loadCaseRelations($customerCase);
    $smsWarning = $this->sendFinalizationSms($finalizationSms, $customerCase);

    return response()->json([
      'success' => true,
      'message' => 'پرونده نهایی شد و از این پس قابل ویرایش یا حذف نیست.',
      'sms_warning' => $smsWarning ?: null,
      'data' => new CustomerCaseResource($customerCase),
    ]);
  }

  public function destroy(CustomerCase $customerCase): JsonResponse
  {
    if ($customerCase->isFinal() && Gate::denies('delete-final-case')) {
      return response()->json([
        'success' => false,
        'message' => 'حذف پرونده نهایی فقط برای کاربران مجاز امکان‌پذیر است.',
      ], 403);
    }

    $customerCase->delete();

    return response()->json([
      'success' => true,
      'message' => $customerCase->isFinal() ? 'پرونده نهایی حذف شد.' : 'پرونده موقت با موفقیت حذف شد.',
    ]);
  }

  private function immutableResponse(): JsonResponse
  {
    return response()->json([
      'success' => false,
      'message' => 'پرونده نهایی قابل ویرایش یا حذف نیست.',
    ], 422);
  }

  private function sendFinalizationSms(
    CaseFinalizationSmsService $service,
    CustomerCase $customerCase,
  ): string {
    try {
      $service->send($customerCase);
      $log = SmsLog::query()->where('event_key', 'case_finalized:' . $customerCase->id)->first();
      if ($log?->status === 'sent') {
        return '';
      }
      return 'ارسال پیامک تأیید نشد. وضعیت و علت را در گزارش پیامک بررسی کنید.';
    } catch (Throwable $exception) {
      Log::error('Unexpected final-case SMS failure', [
        'case_id' => $customerCase->id,
        'reason' => $exception->getMessage(),
      ]);
      return 'ارسال پیامک تأیید نشد؛ گزارش خطا را بررسی کنید.';
    }
  }

  private function normalizedServiceIds(?array $serviceIds): array
  {
    return array_values(array_unique(array_filter(
      array_map('intval', $serviceIds ?? []),
      fn(int $id) => $id > 0,
    )));
  }

  private function serviceSnapshot(array $serviceIds): array
  {
    $services = Service::query()
      ->whereIn('id', $serviceIds)
      ->with('personnel:id,full_name,phone,position')
      ->get(['id', 'name', 'is_active', 'personnel_id'])
      ->keyBy('id');

    return collect($serviceIds)
      ->map(function (int $serviceId) use ($services) {
        $service = $services->get($serviceId);

        if (!$service) {
          return null;
        }

        return [
          'id' => $service->id,
          'name' => $service->name,
          'is_active' => (bool) $service->is_active,
          'personnel_id' => $service->personnel_id,
          'personnel_name' => $service->personnel?->full_name,
          'personnel_phone' => $service->personnel?->phone,
        ];
      })
      ->filter()
      ->values()
      ->all();
  }

  private function generateCaseNumber(int $id): string
  {
    $candidate = 1000000 + $id;

    while (CustomerCase::query()
      ->where('case_number', (string) $candidate)
      ->where('id', '!=', $id)
      ->exists()
    ) {
      $candidate++;
    }

    return (string) $candidate;
  }

  private function attributesFromValidated(array $validated): array
  {
    $fields = [
      'customer_id',
      'case_number',
      'case_date',
      'admission_type',
      'mission_date',
      'contact_time',
      'action_time',
      'subscription_code',
      'caller_name',
      'mission_type',
      'shift',
      'admission_responsible',
      'national_code',
      'postal_code',
      'address',
      'gender',
      'age',
      'medical_history',
      'vehicle',
      'start_km',
      'end_km',
      'driver_name',
      'doctor_name',
      'nurse_name',
      'mission_report',
      'equipment_materials',
      'final_amount',
      'remaining_amount',
      'discount',
      'received_amount',
      'other_costs',
      'receipt_type',
      'total_amount',
      'payment_method',
      'mission_end_time',
      'mission_end_date',
      'doctor_recommendations',
      'receiver_after_mission',
    ];

    $attributes = [];

    foreach ($fields as $field) {
      $attributes[$field] = $validated[$field] ?? null;
    }

    return $attributes;
  }

  private function loadCaseRelations(CustomerCase $customerCase): void
  {
    $customerCase->load([
      'customer' => fn($query) => $query
        ->select('id', 'first_name', 'last_name', 'gender', 'mobile', 'phone', 'national_code', 'postal_code', 'address', 'company')
        ->with('services:id,name,is_active,personnel_id'),
      'services:id,name,is_active,personnel_id',
      'services.personnel:id,full_name,phone,position',
      'creator:id,name,username',
      'finalizedBy:id,name,username',
    ]);
  }
}

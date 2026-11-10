<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\QuickStoreCustomerRequest;
use App\Http\Requests\StoreCustomerRequest;
use App\Http\Requests\UpdateCustomerRequest;
use App\Http\Resources\CustomerResource;
use App\Models\Customer;
use App\Models\CustomerPhone;
use App\Services\WelcomeSmsService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\Rule;
use Throwable;

class CustomerController extends Controller
{
    public function publicLookup(Request $request): JsonResponse
    {
        $number = trim((string) $request->query('number', ''));
        if ($number === '') {
            return response()->json([
                'success' => false,
                'message' => 'پارامتر number الزامی است.',
            ], 422);
        }

        $mobileVariants = CustomerPhone::variants($number);
        $phoneDigits = preg_replace('/\D+/', '', $number) ?? '';
        $phoneVariants = array_values(array_unique(array_filter([
            $number,
            $phoneDigits,
        ])));

        $customer = Customer::query()
            ->select(['id', 'first_name', 'last_name', 'mobile', 'phone', 'address'])
            ->where(function ($query) use ($mobileVariants, $phoneVariants) {
                if ($mobileVariants) {
                    $query->whereIn('mobile', $mobileVariants);
                }

                if ($phoneVariants) {
                    $query->orWhereIn('phone', $phoneVariants);
                }
            })
            ->first();

        if (!$customer) {
            return response()->json([
                'success' => false,
                'message' => 'مشتری‌ای با این شماره پیدا نشد.',
                'data' => null,
            ], 404);
        }

        return response()->json([
            'success' => true,
            'message' => 'اطلاعات مشتری با موفقیت دریافت شد.',
            'data' => [
                'id' => $customer->id,
                'first_name' => $customer->first_name,
                'last_name' => $customer->last_name,
                'full_name' => $customer->full_name,
                'mobile' => $customer->mobile,
                'phone' => $customer->phone,
                'address' => $customer->address,
            ],
        ]);
    }

    public function publicIndex(Request $request): JsonResponse
    {
        $perPage = (int) $request->query('per_page', 20);
        $perPage = $perPage > 0 ? min($perPage, 100) : 20;

        $customers = Customer::query()
            ->select(['id', 'first_name', 'last_name', 'mobile', 'phone', 'address'])
            ->orderBy('id')
            ->paginate($perPage);

        return response()->json([
            'success' => true,
            'message' => 'اطلاعات مشتریان با موفقیت دریافت شد.',
            'data' => collect($customers->items())->map(fn (Customer $customer) => [
                'id' => $customer->id,
                'first_name' => $customer->first_name,
                'last_name' => $customer->last_name,
                'full_name' => $customer->full_name,
                'mobile' => $customer->mobile,
                'phone' => $customer->phone,
                'address' => $customer->address,
            ])->values(),
            'meta' => [
                'current_page' => $customers->currentPage(),
                'last_page' => $customers->lastPage(),
                'per_page' => $customers->perPage(),
                'total' => $customers->total(),
                'from' => $customers->firstItem(),
                'to' => $customers->lastItem(),
            ],
        ]);
    }

    public function index(Request $request): JsonResponse
    {
        $search = trim((string) $request->query('search', ''));
        $limit = (int) $request->query('limit', 30);
        $limit = $limit > 0 ? min($limit, 100) : 30;

        $query = Customer::query()
            ->with(['creator:id,name,username', 'service:id,name', 'services:id,name,is_active'])
            ->latest('id');

        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('first_name', 'like', "%{$search}%")
                    ->orWhere('last_name', 'like', "%{$search}%")
                    ->orWhereRaw(
                        "CONCAT(COALESCE(first_name, ''), ' ', COALESCE(last_name, '')) like ?",
                        ["%{$search}%"]
                    )
                    ->orWhere('mobile', 'like', "%{$search}%")
                    ->orWhere('phone', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%")
                    ->orWhere('company', 'like', "%{$search}%")
                    ->orWhere('acquaintance_type', 'like', "%{$search}%")
                    ->orWhere('national_code', 'like', "%{$search}%")
                    ->orWhere('postal_code', 'like', "%{$search}%")
                    ->orWhere('address', 'like', "%{$search}%")
                    ->orWhere('description', 'like', "%{$search}%")
                    ->orWhereHas('services', function ($serviceQuery) use ($search) {
                        $serviceQuery->where('services.name', 'like', "%{$search}%");
                    });
            });
        }

        $customers = $query->paginate($limit);

        return response()->json([
            'success' => true,
            'message' => 'لیست مشتریان با موفقیت دریافت شد.',
            'data' => CustomerResource::collection($customers->items()),
            'meta' => [
                'currentPage' => $customers->currentPage(),
                'lastPage' => $customers->lastPage(),
                'perPage' => $customers->perPage(),
                'total' => $customers->total(),
            ],
        ]);
    }

    public function quickStore(QuickStoreCustomerRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $createdBy = $request->user()?->id;
        $serviceIds = array_values(array_unique($validated['service_ids'] ?? []));

        $customer = DB::transaction(function () use ($validated, $createdBy, $serviceIds) {
            $customer = Customer::create([
                'first_name' => $validated['first_name'],
                'last_name' => $validated['last_name'] ?? null,
                'gender' => $validated['gender'] ?? null,
                'mobile' => $validated['mobile'],
                'phone' => $validated['phone'] ?? null,
                'email' => $validated['email'] ?? null,
                'company' => $validated['company'] ?? null,
                'customer_type' => $validated['customer_type'] ?? 'bronze',
                'service_id' => $serviceIds[0] ?? null,
                'description' => $validated['description'] ?? null,
                'created_by' => $createdBy,
            ]);

            $this->recordCallServices($customer, $serviceIds, $validated, $createdBy);

            return $customer;
        });

        $customer->load(['creator:id,name,username', 'service:id,name', 'services:id,name,is_active']);
        $this->sendWelcomeSms($customer);

        return response()->json([
            'success' => true,
            'message' => count($serviceIds) > 0
                ? 'مشتری و خدمات انتخاب‌شده با موفقیت ثبت شدند.'
                : 'مشتری با فرم سریع با موفقیت ثبت شد.',
            'data' => new CustomerResource($customer),
        ], 201);
    }

    public function storeCallServices(Request $request, Customer $customer): JsonResponse
    {
        $request->merge(['mobile' => CustomerPhone::forStorage($request->input('mobile'))]);
        $validated = $request->validate([
            'mobile' => ['required', 'string', 'max:20', 'regex:/^[0-9]+$/D'],
            'incoming_call_id' => ['nullable', 'string', 'max:100'],
            'service_ids' => ['required', 'array', 'min:1', 'max:50'],
            'service_ids.*' => ['integer', 'distinct', Rule::exists('services', 'id')->where('is_active', true)],
        ]);

        $customer = DB::transaction(function () use ($customer, $request, $validated) {
            $customer = Customer::query()->lockForUpdate()->findOrFail($customer->id);
            $this->recordCallServices($customer, $validated['service_ids'], $validated, $request->user()->id);

            return $customer;
        });

        $customer->load(['creator:id,name,username', 'service:id,name', 'services:id,name,is_active']);

        return response()->json([
            'success' => true,
            'message' => 'درخواست خدمات مشتری با موفقیت ثبت شد.',
            'data' => new CustomerResource($customer),
        ], 201);
    }

    private function recordCallServices(Customer $customer, array $serviceIds, array $data, ?int $userId): void
    {
        if ($serviceIds === []) {
            return;
        }

        $customer->services()->syncWithoutDetaching($serviceIds);

        if ($customer->service_id === null) {
            $customer->update(['service_id' => $serviceIds[0]]);
        }

        foreach ($serviceIds as $serviceId) {
            $attributes = [
                'caller_number' => $data['mobile'],
                'requested_at' => now(),
                'status' => 'pending',
                'description' => $data['description'] ?? null,
                'created_by' => $userId,
            ];
            $callId = $data['incoming_call_id'] ?? null;

            if ($callId === null) {
                $customer->serviceRequests()->create(['service_id' => $serviceId, ...$attributes]);
            } else {
                $customer->serviceRequests()->firstOrCreate(
                    ['service_id' => $serviceId, 'incoming_call_id' => $callId],
                    $attributes,
                );
            }
        }
    }

    public function store(StoreCustomerRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $serviceIds = array_values(array_unique($validated['service_ids'] ?? []));

        $customer = DB::transaction(function () use ($request, $validated, $serviceIds) {
            $customer = Customer::create([
                'first_name' => $validated['first_name'],
                'last_name' => $validated['last_name'] ?? null,
                'gender' => $validated['gender'] ?? null,
                'mobile' => $validated['mobile'],
                'phone' => $validated['phone'] ?? null,
                'email' => $validated['email'] ?? null,
                'company' => $validated['company'] ?? null,
                'acquaintance_type' => $validated['acquaintance_type'] ?? null,
                'national_code' => $validated['national_code'] ?? null,
                'postal_code' => $validated['postal_code'] ?? null,
                'address' => $validated['address'] ?? null,
                'birth_date' => $validated['birth_date'] ?? null,
                'first_purchase_date' => $validated['first_purchase_date'] ?? null,
                'first_service_date' => $validated['first_service_date'] ?? null,
                'customer_type' => $validated['customer_type'] ?? 'bronze',
                'service_id' => $serviceIds[0] ?? null,
                'description' => $validated['description'] ?? null,
                'created_by' => $request->user()?->id,
            ]);

            $customer->services()->sync($serviceIds);
            return $customer;
        });

        $customer->load(['creator:id,name,username', 'service:id,name', 'services:id,name,is_active']);
        $this->sendWelcomeSms($customer);

        return response()->json([
            'success' => true,
            'message' => 'مشتری با موفقیت ثبت شد.',
            'data' => new CustomerResource($customer),
        ], 201);
    }

    private function sendWelcomeSms(Customer $customer): void
    {
        try {
            app(WelcomeSmsService::class)->send($customer);
        } catch (Throwable $exception) {
            // A provider/database logging failure must not turn a successful registration into 500.
            Log::error('Unexpected welcome SMS failure', [
                'customer_id' => $customer->id,
                'reason' => $exception->getMessage(),
            ]);
        }
    }

    public function show(Customer $customer): JsonResponse
    {
        $customer->loadMissing(['creator:id,name,username', 'service:id,name', 'services:id,name,is_active']);

        $purchases = method_exists($customer, 'purchases')
            ? $customer->purchases()->latest('id')->get()
            : [];

        $serviceRequests = method_exists($customer, 'serviceRequests')
            ? $customer->serviceRequests()->with('service')->latest('id')->get()
            : [];

        $smsLogs = method_exists($customer, 'smsLogs')
            ? $customer->smsLogs()->latest('id')->get()
            : [];

        return response()->json([
            'success' => true,
            'message' => 'اطلاعات مشتری دریافت شد.',
            'data' => [
                'customer' => new CustomerResource($customer),
                'serviceIds' => $customer->services->pluck('id')->values()->all(),
                'services' => $customer->services->map(fn($service) => [
                    'id' => $service->id,
                    'name' => $service->name,
                    'is_active' => (bool) $service->is_active,
                ])->values()->all(),
                'purchases' => $purchases,
                'serviceRequests' => $serviceRequests,
                'smsLogs' => $smsLogs,
            ],
        ]);
    }

    public function update(UpdateCustomerRequest $request, Customer $customer): JsonResponse
    {
        $validated = $request->validated();
        $hasServiceIds = array_key_exists('service_ids', $validated);
        $serviceIds = array_values(array_unique($validated['service_ids'] ?? []));

        DB::transaction(function () use ($customer, $validated, $serviceIds, $hasServiceIds) {
            $attributes = [
                'first_name' => $validated['first_name'],
                'last_name' => $validated['last_name'] ?? null,
                'gender' => $validated['gender'] ?? null,
                'mobile' => $validated['mobile'],
                'phone' => $validated['phone'] ?? null,
                'email' => $validated['email'] ?? null,
                'company' => $validated['company'] ?? null,
                'acquaintance_type' => $validated['acquaintance_type'] ?? null,
                'national_code' => $validated['national_code'] ?? null,
                'postal_code' => $validated['postal_code'] ?? null,
                'address' => $validated['address'] ?? null,
                'birth_date' => $validated['birth_date'] ?? null,
                'first_purchase_date' => $validated['first_purchase_date'] ?? null,
                'first_service_date' => $validated['first_service_date'] ?? null,
                'customer_type' => $validated['customer_type'] ?? 'bronze',
                'description' => $validated['description'] ?? null,
            ];

            if ($hasServiceIds) {
                $attributes['service_id'] = $serviceIds[0] ?? null;
            }

            $customer->update($attributes);

            if ($hasServiceIds) {
                $customer->services()->sync($serviceIds);
            }
        });

        $customer->load(['creator:id,name,username', 'service:id,name', 'services:id,name,is_active']);

        return response()->json([
            'success' => true,
            'message' => 'اطلاعات مشتری با موفقیت بروزرسانی شد.',
            'data' => new CustomerResource($customer),
        ]);
    }

    public function destroy(Customer $customer): JsonResponse
    {
        if (method_exists($customer, 'cases') && $customer->cases()->exists()) {
            return response()->json([
                'success' => false,
                'message' => 'این مشتری دارای پرونده است و قابل حذف نیست.',
            ], 422);
        }

        $customer->delete();

        return response()->json([
            'success' => true,
            'message' => 'مشتری با موفقیت حذف شد.',
        ]);
    }
}

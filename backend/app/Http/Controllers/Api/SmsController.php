<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\BulkSendSmsRequest;
use App\Http\Requests\SendSmsRequest;
use App\Http\Requests\UpdateSmsSettingsRequest;
use App\Models\Customer;
use App\Models\SmsCampaign;
use App\Models\SmsLog;
use App\Models\SmsSetting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Throwable;

class SmsController extends Controller
{
  public function logs(Request $request): JsonResponse
  {
    $search = trim((string) $request->input('search', ''));
    $status = trim((string) $request->input('status', ''));
    $limit = (int) $request->input('limit', 30);

    $limit = $limit > 0 ? min($limit, 100) : 30;

    $query = SmsLog::query()
      ->with(['customer', 'sender', 'campaign'])
      ->latest('sent_at')
      ->latest('id');

    if ($status !== '') {
      $query->where('status', $status);
    }

    if ($search !== '') {
      $query->where(function ($q) use ($search) {
        $q->where('mobile', 'like', "%{$search}%")
          ->orWhere('message', 'like', "%{$search}%")
          ->orWhere('status', 'like', "%{$search}%")
          ->orWhere('provider', 'like', "%{$search}%")
          ->orWhere('sms_type', 'like', "%{$search}%")
          ->orWhereHas('customer', function ($customerQuery) use ($search) {
            $customerQuery
              ->where('first_name', 'like', "%{$search}%")
              ->orWhere('last_name', 'like', "%{$search}%")
              ->orWhere('mobile', 'like', "%{$search}%")
              ->orWhere('phone', 'like', "%{$search}%")
              ->orWhere('company', 'like', "%{$search}%");
          })
          ->orWhereHas('sender', function ($senderQuery) use ($search) {
            $senderQuery
              ->where('name', 'like', "%{$search}%")
              ->orWhere('username', 'like', "%{$search}%");
          });
      });
    }

    $items = $query->paginate($limit);

    return response()->json([
      'success' => true,
      'message' => 'لیست پیامک‌ها با موفقیت دریافت شد.',
      'data' => $items->getCollection()->map(function (SmsLog $item) {
        return [
          'id' => $item->id,
          'customer_id' => $item->customer_id,
          'campaign_id' => $item->campaign_id,
          'mobile' => $item->mobile,
          'message' => $item->message,
          'sms_type' => $item->sms_type,
          'status' => $item->status,
          'provider' => $item->provider,
          'provider_message_id' => $item->provider_message_id,
          'sent_by' => $item->sent_by,
          'sent_at' => optional($item->sent_at)?->toDateTimeString(),
          'created_at' => optional($item->created_at)?->toDateTimeString(),
          'updated_at' => optional($item->updated_at)?->toDateTimeString(),

          'customer' => $item->customer ? [
            'id' => $item->customer->id,
            'first_name' => $item->customer->first_name,
            'last_name' => $item->customer->last_name,
            'full_name' => trim(($item->customer->first_name ?? '') . ' ' . ($item->customer->last_name ?? '')),
            'mobile' => $item->customer->mobile,
          ] : null,

          'sender' => $item->sender ? [
            'id' => $item->sender->id,
            'name' => $item->sender->name,
            'username' => $item->sender->username,
          ] : null,

          'campaign' => $item->campaign ? [
            'id' => $item->campaign->id,
            'target_group' => $item->campaign->target_group,
            'status' => $item->campaign->status,
          ] : null,
        ];
      })->values(),
      'meta' => [
        'currentPage' => $items->currentPage(),
        'lastPage' => $items->lastPage(),
        'perPage' => $items->perPage(),
        'total' => $items->total(),
      ],
    ]);
  }

  public function send(SendSmsRequest $request): JsonResponse
  {
    $customerId = $request->input('customer_id');
    $mobile = $request->input('mobile');
    $message = $request->input('message');

    if ($customerId) {
      $customer = Customer::query()->find($customerId);

      if (!$customer) {
        return response()->json([
          'success' => false,
          'message' => 'مشتری انتخاب‌شده یافت نشد.',
        ], 422);
      }

      if ($customer->mobile !== $mobile) {
        return response()->json([
          'success' => false,
          'message' => 'شماره همراه ارسالی با شماره مشتری مطابقت ندارد.',
        ], 422);
      }
    }

    $smsLog = SmsLog::query()->create([
      'customer_id' => $customerId,
      'campaign_id' => null,
      'mobile' => $mobile,
      'message' => $message,
      'sms_type' => 'manual',
      'status' => 'pending',
      'provider' => 'mock',
      'provider_message_id' => null,
      'sent_by' => auth()->id(),
      'sent_at' => null,
    ]);

    try {
      if (str_contains(mb_strtolower($message), 'fail-test')) {
        throw new \RuntimeException('خطای تستی ارسال پیامک');
      }

      $providerMessageId = 'mock-' . $smsLog->id . '-' . now()->timestamp;

      $smsLog->update([
        'status' => 'sent',
        'provider' => 'mock',
        'provider_message_id' => $providerMessageId,
        'sent_at' => now(),
      ]);

      return response()->json([
        'success' => true,
        'message' => 'پیامک با موفقیت ارسال شد.',
        'data' => [
          'id' => $smsLog->id,
          'customer_id' => $smsLog->customer_id,
          'campaign_id' => $smsLog->campaign_id,
          'mobile' => $smsLog->mobile,
          'message' => $smsLog->message,
          'sms_type' => $smsLog->sms_type,
          'status' => $smsLog->status,
          'provider' => $smsLog->provider,
          'provider_message_id' => $smsLog->provider_message_id,
          'sent_by' => $smsLog->sent_by,
          'sent_at' => optional($smsLog->sent_at)?->toDateTimeString(),
          'created_at' => optional($smsLog->created_at)?->toDateTimeString(),
        ],
      ]);
    } catch (Throwable $exception) {
      $smsLog->update([
        'status' => 'failed',
        'provider' => 'mock',
        'provider_message_id' => null,
        'sent_at' => null,
      ]);

      return response()->json([
        'success' => false,
        'message' => $exception->getMessage() ?: 'ارسال پیامک انجام نشد.',
      ], 500);
    }
  }

  public function settings(): JsonResponse
  {
    $settings = SmsSetting::query()->first();

    if (!$settings) {
      $settings = SmsSetting::query()->create([
        'welcome_sms_enabled' => false,
        'after_call_sms_enabled' => false,
        'pattern_code' => null,
        'updated_by' => auth()->id(),
      ]);
    }

    return response()->json([
      'success' => true,
      'message' => 'تنظیمات پیامک با موفقیت دریافت شد.',
      'data' => [
        'welcome_sms_enabled' => (bool) $settings->welcome_sms_enabled,
        'after_call_sms_enabled' => (bool) $settings->after_call_sms_enabled,
        'pattern_code' => $settings->pattern_code,
      ],
    ]);
  }

  public function updateSettings(UpdateSmsSettingsRequest $request): JsonResponse
  {
    $settings = SmsSetting::query()->first();

    if (!$settings) {
      $settings = new SmsSetting();
    }

    $settings->fill([
      'welcome_sms_enabled' => $request->boolean('welcome_sms_enabled'),
      'after_call_sms_enabled' => $request->boolean('after_call_sms_enabled'),
      'pattern_code' => $request->input('pattern_code'),
      'updated_by' => auth()->id(),
    ]);

    $settings->save();

    return response()->json([
      'success' => true,
      'message' => 'تنظیمات پیامک با موفقیت ذخیره شد.',
      'data' => [
        'welcome_sms_enabled' => (bool) $settings->welcome_sms_enabled,
        'after_call_sms_enabled' => (bool) $settings->after_call_sms_enabled,
        'pattern_code' => $settings->pattern_code,
      ],
    ]);
  }

  public function campaigns(): JsonResponse
  {
    $items = SmsCampaign::query()
      ->with('sender')
      ->latest('sent_at')
      ->latest('id')
      ->get();

    return response()->json([
      'success' => true,
      'message' => 'لیست ارسال‌های گروهی با موفقیت دریافت شد.',
      'data' => $items->map(function (SmsCampaign $item) {
        return [
          'id' => $item->id,
          'target_group' => $item->target_group,
          'message' => $item->message,
          'status' => $item->status,
          'total_recipients' => $item->total_recipients,
          'sent_count' => $item->sent_count,
          'failed_count' => $item->failed_count,
          'sent_by' => $item->sent_by,
          'sent_at' => optional($item->sent_at)?->toDateTimeString(),
          'created_at' => optional($item->created_at)?->toDateTimeString(),
          'updated_at' => optional($item->updated_at)?->toDateTimeString(),
          'sender' => $item->sender ? [
            'id' => $item->sender->id,
            'name' => $item->sender->name,
            'username' => $item->sender->username,
          ] : null,
        ];
      })->values(),
    ]);
  }

  public function bulkSend(BulkSendSmsRequest $request): JsonResponse
  {
    $targetGroup = $request->input('target_group');
    $message = $request->input('message');

    $customers = $this->resolveCustomersByTargetGroup($targetGroup);

    if ($customers->isEmpty()) {
      return response()->json([
        'success' => false,
        'message' => 'مشتری واجد شرایطی برای این گروه یافت نشد.',
      ], 422);
    }

    $campaign = SmsCampaign::query()->create([
      'target_group' => $targetGroup,
      'message' => $message,
      'status' => 'pending',
      'total_recipients' => $customers->count(),
      'sent_count' => 0,
      'failed_count' => 0,
      'sent_by' => auth()->id(),
      'sent_at' => null,
    ]);

    $sentCount = 0;
    $failedCount = 0;

    DB::beginTransaction();

    try {
      foreach ($customers as $customer) {
        $smsLog = SmsLog::query()->create([
          'customer_id' => $customer->id,
          'campaign_id' => $campaign->id,
          'mobile' => $customer->mobile,
          'message' => $message,
          'sms_type' => 'campaign',
          'status' => 'pending',
          'provider' => 'mock',
          'provider_message_id' => null,
          'sent_by' => auth()->id(),
          'sent_at' => null,
        ]);

        try {
          if (str_contains(mb_strtolower($message), 'fail-test')) {
            throw new \RuntimeException('خطای تستی ارسال پیامک');
          }

          $providerMessageId = 'mock-campaign-' . $campaign->id . '-' . $smsLog->id . '-' . now()->timestamp;

          $smsLog->update([
            'status' => 'sent',
            'provider' => 'mock',
            'provider_message_id' => $providerMessageId,
            'sent_at' => now(),
          ]);

          $sentCount++;
        } catch (Throwable $exception) {
          $smsLog->update([
            'status' => 'failed',
            'provider' => 'mock',
            'provider_message_id' => null,
            'sent_at' => null,
          ]);

          $failedCount++;
        }
      }

      $campaign->update([
        'status' => $sentCount > 0 ? 'sent' : 'failed',
        'sent_count' => $sentCount,
        'failed_count' => $failedCount,
        'sent_at' => now(),
      ]);

      DB::commit();

      return response()->json([
        'success' => true,
        'message' => 'ارسال گروهی پیامک با موفقیت انجام شد.',
        'data' => [
          'campaign_id' => $campaign->id,
          'target_group' => $campaign->target_group,
          'status' => $campaign->status,
          'total_recipients' => $campaign->total_recipients,
          'sent_count' => $campaign->sent_count,
          'failed_count' => $campaign->failed_count,
          'sent_at' => optional($campaign->sent_at)?->toDateTimeString(),
        ],
      ]);
    } catch (Throwable $exception) {
      DB::rollBack();

      $campaign->update([
        'status' => 'failed',
        'sent_count' => 0,
        'failed_count' => $campaign->total_recipients,
        'sent_at' => null,
      ]);

      return response()->json([
        'success' => false,
        'message' => $exception->getMessage() ?: 'ارسال گروهی انجام نشد.',
      ], 500);
    }
  }

  private function resolveCustomersByTargetGroup(string $targetGroup)
  {
    return match ($targetGroup) {
      'gold' => Customer::query()
        ->where('customer_type', 'gold')
        ->get(),

      'silver' => Customer::query()
        ->where('customer_type', 'silver')
        ->get(),

      'bronze' => Customer::query()
        ->where('customer_type', 'bronze')
        ->get(),

      'new_customers_this_month' => Customer::query()
        ->whereYear('created_at', now()->year)
        ->whereMonth('created_at', now()->month)
        ->get(),

      'inactive_for_6_months' => Customer::query()
        ->whereDoesntHave('serviceRequests', function ($query) {
          $query->where('requested_at', '>=', now()->subMonths(6));
        })
        ->get(),

      default => collect(),
    };
  }
}
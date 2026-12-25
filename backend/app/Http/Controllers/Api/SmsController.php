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
use App\Services\WelcomeSmsService;
use App\Services\SmsHubService;
use App\Services\SmsHubException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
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
          ->orWhere('provider_error', 'like', "%{$search}%")
          ->orWhere('provider_error_code', 'like', "%{$search}%")
          ->orWhere('provider_message_id', 'like', "%{$search}%")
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
          'provider_error_code' => $item->provider_error_code,
          'provider_error' => $item->provider_error,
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

  public function send(SendSmsRequest $request, SmsHubService $provider): JsonResponse
  {
    $mobile = SmsHubService::normalizeMobile((string) $request->input('mobile'));
    $message = SmsHubService::withRequiredFooter((string) $request->input('message'));
    $customerId = $request->input('customer_id');
    $customer = $customerId ? Customer::query()->find($customerId) : null;
    if ($customerId && (!$customer || SmsHubService::normalizeMobile((string) $customer->mobile) !== $mobile)) {
      return response()->json(['success' => false, 'message' => 'شماره گیرنده با شماره مشتری مطابقت ندارد.'], 422);
    }
    $settings = $this->getSettings();
    $vars = [...WelcomeSmsService::customerVariables($customer, $mobile), 'message' => $message];
    $log = $this->createSmsLog($mobile, $message, 'manual', $customerId, null, auth()->id());
    try {
      $id = $provider->send($settings, 'manual', $mobile, $message, $vars);
      $log->update(['status' => 'sent', 'provider_message_id' => $id, 'sent_at' => now()]);
      $modeLabel = (string) ($settings->sms_mode ?? 'pattern') === 'direct' ? 'مستقیم' : 'پترنی';
      return response()->json(['success' => true, 'message' => "درخواست ارسال {$modeLabel} در 1b1 ثبت شد.", 'data' => [
        'id' => $log->id, 'provider_message_id' => $id, 'status' => 'sent',
      ]]);
    } catch (Throwable $e) {
      $this->failSmsLog($log, $e);
      return $this->sendErrorResponse($e);
    }
  }

  public function settings(): JsonResponse
  {
    return response()->json([
      'success' => true,
      'message' => 'تنظیمات پیامک دریافت شد.',
      'data' => $this->settingsPayload($this->getSettings()),
    ]);
  }

  public function updateSettings(UpdateSmsSettingsRequest $request): JsonResponse
  {
    $settings = $this->getSettings();
    $fields = $request->safe()->only([
      'sms_enabled', 'sms_mode', 'welcome_sms_enabled', 'welcome_sms_template', 'direct_welcome_sms_template',
      'after_call_sms_enabled', 'after_call_sms_template', 'direct_after_call_sms_template',
      'api_username', 'api_token', 'api_base_url', 'api_timeout', 'source_address_mode', 'source_address',
      'public_source_address', 'dedicated_source_address',
      'welcome_pattern_code', 'welcome_pattern_variables',
      'after_call_pattern_code', 'after_call_pattern_variables',
      'manual_pattern_code', 'manual_pattern_variables',
      'campaign_pattern_code', 'campaign_pattern_variables',
    ]);
    // A blank password on PUT deliberately means KEEP the previously stored password.
    if ($request->filled('api_password')) {
      $fields['api_password'] = $request->input('api_password');
    }
    if ($request->filled('api_token')) {
      $fields['api_token'] = $request->input('api_token');
    } else {
      unset($fields['api_token']);
    }
    $settings->fill($fields);
    $settings->updated_by = auth()->id();
    $settings->save();
    return response()->json([
      'success' => true, 'message' => 'تنظیمات 1b1 ذخیره شد.',
      'data' => $this->settingsPayload($settings),
    ]);
  }

  public function testConnection(SmsHubService $provider): JsonResponse
  {
    try {
      $credit = $provider->checkConnection($this->getSettings());
      return response()->json([
        'success' => true,
        'message' => 'ارتباط با 1b1 برقرار است. اعتبار اعلام‌شده: ' . $credit,
        'data' => ['credit' => $credit],
      ]);
    } catch (Throwable $e) {
      return $this->sendErrorResponse($e);
    }
  }

  private function getSettings(): SmsSetting
  {
    return SmsSetting::query()->first() ?: SmsSetting::query()->create([
      'sms_enabled' => false,
      'sms_mode' => 'direct',
      'welcome_sms_enabled' => false,
      'welcome_sms_template' => '',
      'direct_welcome_sms_template' => '',
      'after_call_sms_enabled' => false,
      'after_call_sms_template' => '',
      'direct_after_call_sms_template' => '',
      'api_base_url' => SmsHubService::DEFAULT_BASE_URL,
      'api_timeout' => 15,
      'source_address_mode' => 'default',
      'source_address' => (string) config('services.sms.source_address', ''),
      'public_source_address' => (string) config('services.sms.source_address', ''),
      'dedicated_source_address' => '',
      'welcome_pattern_variables' => '',
      'after_call_pattern_variables' => '',
      'manual_pattern_variables' => 'message',
      'campaign_pattern_variables' => 'message',
      'updated_by' => auth()->id(),
    ]);
  }

  private function settingsPayload(SmsSetting $settings): array
  {
    $data = [
      'sms_enabled' => (bool) $settings->sms_enabled,
      'sms_mode' => $settings->sms_mode ?: 'direct',
      'welcome_sms_enabled' => (bool) $settings->welcome_sms_enabled,
      'welcome_sms_template' => (string) ($settings->welcome_sms_template ?: ''),
      'direct_welcome_sms_template' => (string) ($settings->direct_welcome_sms_template ?: ''),
      'after_call_sms_enabled' => (bool) $settings->after_call_sms_enabled,
      'after_call_sms_template' => (string) ($settings->after_call_sms_template ?: ''),
      'direct_after_call_sms_template' => (string) ($settings->direct_after_call_sms_template ?: ''),
      'api_username' => $settings->api_username ?: '',
      'api_token' => '',
      'has_api_token' => (bool) $settings->api_token,
      'api_password' => '', // Never send a secret to the browser.
      'has_api_password' => (bool) $settings->api_password,
      'api_base_url' => $settings->api_base_url ?: SmsHubService::DEFAULT_BASE_URL,
      'api_timeout' => (int) ($settings->api_timeout ?: 15),
      'source_address_mode' => in_array((string) $settings->source_address_mode, ['default', 'custom'], true)
        ? (string) $settings->source_address_mode
        : ((string) ($settings->source_address ?? '') !== '' ? 'custom' : 'default'),
      'source_address' => (string) ($settings->source_address ?: config('services.sms.source_address', '')),
      'public_source_address' => (string) ($settings->public_source_address ?: ($settings->source_address ?: config('services.sms.source_address', ''))),
      'dedicated_source_address' => (string) ($settings->dedicated_source_address ?: ''),
    ];
    foreach (['welcome', 'after_call', 'manual', 'campaign'] as $kind) {
      $data[$kind . '_pattern_code'] = $settings->{$kind . '_pattern_code'} ?: '';
      $data[$kind . '_pattern_variables'] = (string) ($settings->{$kind . '_pattern_variables'} ?: '');
    }
    return $data;
  }

  private function createSmsLog(string $mobile, string $message, string $type, ?int $customerId, ?int $campaignId, ?int $senderId): SmsLog
  {
    return SmsLog::query()->create([
      'mobile' => $mobile, 'message' => $message,
      'customer_id' => $customerId, 'campaign_id' => $campaignId,
      'sms_type' => $type, 'status' => 'pending',
      'provider' => '1b1', 'sent_by' => $senderId,
    ]);
  }

  private function failSmsLog(SmsLog $log, Throwable $e): void
  {
    $log->update([
      'status' => 'failed', 'provider_message_id' => null, 'sent_at' => null,
      'provider_error' => $e->getMessage(),
      'provider_error_code' => $e instanceof SmsHubException ? $e->providerCode : null,
    ]);
    Log::warning('1b1 SMS request failed', [
      'sms_log_id' => $log->id,
      'error' => $e->getMessage(),
      'provider_code' => $e instanceof SmsHubException ? $e->providerCode : null,
    ]);
  }

  private function sendErrorResponse(Throwable $e): JsonResponse
  {
    $exception = $e instanceof SmsHubException ? $e : null;
    return response()->json([
      'success' => false,
      'message' => $exception?->getMessage() ?: 'ارسال پیامک به دلیل خطای داخلی انجام نشد.',
      'details' => $exception?->details(),
    ], $exception?->clientStatus ?? 500);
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

  public function bulkSend(BulkSendSmsRequest $request, SmsHubService $provider): JsonResponse
  {
    $targetGroup = (string) $request->input('target_group');
    $message = SmsHubService::withRequiredFooter((string) $request->input('message'));
    $customers = $this->resolveCustomersByTargetGroup($targetGroup);
    if ($customers->isEmpty()) {
      return response()->json(['success' => false, 'message' => 'مشتری واجد شرایطی برای این گروه یافت نشد.'], 422);
    }
    $settings = $this->getSettings();
    if (!$settings->sms_enabled) {
      return response()->json(['success' => false, 'message' => 'ارسال پیامک غیرفعال است یا تنظیمات روش ارسال کامل نشده است.'], 422);
    }
    $campaign = SmsCampaign::query()->create([
      'target_group' => $targetGroup, 'message' => $message,
      'status' => 'pending', 'total_recipients' => $customers->count(),
      'sent_count' => 0, 'failed_count' => 0,
      'sent_by' => auth()->id(), 'sent_at' => null,
    ]);
    $sent = 0;
    $failed = 0;
    $failures = [];
    $logs = [];
    $mobiles = [];
    foreach ($customers as $customer) {
      $mobile = SmsHubService::normalizeMobile((string) $customer->mobile);
      $mobiles[] = $mobile;
      $logs[] = [$this->createSmsLog($mobile, $message, 'campaign', $customer->id, $campaign->id, auth()->id()), $mobile];
    }
    $uniqueMobiles = array_values(array_unique($mobiles));
    $batchError = null;
    try {
      $ids = $provider->sendBulk($settings, $uniqueMobiles, $message);
      if (count($ids) !== count($uniqueMobiles)) {
        throw new SmsHubException('تعداد پاسخ‌های سرویس با گیرندگان مطابقت ندارد؛ وضعیت ارسال نامشخص است.');
      }
      $ids = array_combine($uniqueMobiles, $ids);
    } catch (Throwable $e) {
      $batchError = $e;
    }
    foreach ($logs as [$log, $mobile]) {
      try {
        if ($batchError) throw $batchError;
        $id = SmsHubService::validateMessageId($ids[$mobile] ?? null);
        $log->update(['status' => 'sent', 'provider_message_id' => $id, 'sent_at' => now()]);
        $sent++;
      } catch (Throwable $e) {
        $this->failSmsLog($log, $e);
        $failed++;
        if (count($failures) < 10) $failures[] = ['mobile' => $mobile, 'message' => $e->getMessage(), 'provider_code' => $e instanceof SmsHubException ? $e->providerCode : null];
      }
    }
    $campaign->update([
      'status' => $sent > 0 ? 'sent' : 'failed',
      'sent_count' => $sent, 'failed_count' => $failed, 'sent_at' => now(),
    ]);
    $summary = "ارسال گروهی: {$sent} موفق، {$failed} ناموفق از {$customers->count()} گیرنده.";
    return response()->json([
      'success' => $failed === 0,
      'message' => $summary . ($failures ? ' علت اولین خطا: ' . $failures[0]['message'] : ''),
      'errors' => $failures,
      'data' => [
        'campaign_id' => $campaign->id, 'status' => $campaign->status,
        'target_group' => $targetGroup, 'total_recipients' => $customers->count(),
        'sent_count' => $sent, 'failed_count' => $failed,
      ],
    ], $sent > 0 || $failed === 0 ? 200 : 422);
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

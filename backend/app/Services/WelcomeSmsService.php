<?php

namespace App\Services;

use App\Models\Customer;
use App\Models\SmsLog;
use App\Models\SmsSetting;
use Illuminate\Support\Facades\Log;
use Throwable;

class WelcomeSmsService
{
    public const VARIABLES = ['name', 'first_name', 'last_name', 'mobile', 'phone', 'company'];

    public function __construct(private readonly SmsHubService $provider) {}

    public static function customerVariables(?Customer $customer, string $mobile): array
    {
        return [
            'name' => $customer?->full_name ?: 'مشتری',
            'first_name' => (string) ($customer?->first_name ?? ''),
            'last_name' => (string) ($customer?->last_name ?? ''),
            'mobile' => $mobile,
            'phone' => (string) ($customer?->phone ?? ''),
            'company' => (string) ($customer?->company ?? ''),
        ];
    }

    /** Customer creation is never reversed when an SMS fails. */
    public function send(Customer $customer): void
    {
        $settings = SmsSetting::query()->first();
        if (!$settings?->sms_enabled || !$settings->welcome_sms_enabled) return;
        $mobile = SmsHubService::normalizeMobile((string) $customer->mobile);
        $vars = self::customerVariables($customer, $mobile);
        // Text is a local audit/preview only. The local template body lives at 1b1.
        $template = (string) ($settings->sms_mode === 'direct'
            ? ($settings->direct_welcome_sms_template ?: $settings->welcome_sms_template)
            : $settings->welcome_sms_template);
        $message = strtr($template, [
            '{name}' => $vars['name'], '{first_name}' => $vars['first_name'],
            '{last_name}' => $vars['last_name'], '{mobile}' => $vars['mobile'],
            '{phone}' => $vars['phone'], '{company}' => $vars['company'],
        ]);
        if ($settings->sms_mode === 'direct' && trim($message) === '') {
            Log::notice('Welcome SMS skipped: direct template is empty', ['customer_id' => $customer->id]);
            return;
        }
        $message = SmsHubService::withRequiredFooter($message);
        $log = SmsLog::query()->create([
            'customer_id' => $customer->id, 'mobile' => $mobile,
            'message' => $message, 'sms_type' => 'welcome', 'status' => 'pending',
            'provider' => '1b1', 'sent_by' => $customer->created_by,
        ]);
        try {
            $id = $this->provider->send($settings, 'welcome', $mobile, $message, $vars);
            $log->update(['status' => 'sent', 'provider_message_id' => $id, 'sent_at' => now()]);
        } catch (Throwable $e) {
            $log->update([
                'status' => 'failed', 'provider_error' => $e->getMessage(),
                'provider_error_code' => $e instanceof SmsHubException ? $e->providerCode : null,
            ]);
            Log::warning('1b1 welcome SMS failed', ['sms_log_id' => $log->id, 'error' => $e->getMessage()]);
        }
    }
}

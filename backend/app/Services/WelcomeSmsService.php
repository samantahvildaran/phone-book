<?php

namespace App\Services;

use App\Models\Customer;
use App\Models\SmsLog;
use App\Models\SmsSetting;
use Illuminate\Support\Facades\Log;
use Throwable;

class WelcomeSmsService
{
    public const VARIABLES = ['name', 'first_name', 'last_name', 'mobile', 'phone', 'company', 'gender'];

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
            'gender' => self::genderLabel($customer?->gender),
        ];
    }

    public static function genderLabel(?string $gender): string
    {
        return match ($gender) {
            'female' => 'خانم',
            'male' => 'آقای',
            default => '',
        };
    }

    /** Customer creation is never reversed when an SMS fails. */
    public function send(Customer $customer): void
    {
        $settings = SmsSetting::query()->first();
        $mobile = SmsHubService::normalizeMobile((string) $customer->mobile);
        $vars = self::customerVariables($customer, $mobile);
        // Text is a local audit/preview only. The local template body lives at 1b1.
        $template = (string) ($settings?->sms_mode === 'direct'
            ? ($settings->direct_welcome_sms_template ?: $settings->welcome_sms_template)
            : ($settings?->welcome_sms_template ?? ''));
        $message = strtr($template, [
            '{name}' => $vars['name'], '{first_name}' => $vars['first_name'],
            '{last_name}' => $vars['last_name'], '{mobile}' => $vars['mobile'],
            '{phone}' => $vars['phone'], '{company}' => $vars['company'],
            '{gender}' => $vars['gender'],
        ]);
        $log = $this->createLog($customer, $mobile, SmsHubService::withRequiredFooter($message));
        if (!$log) return;

        if (!$settings) {
            $this->fail($log, 'تنظیمات پیامک پیدا نشد.');
            return;
        }
        if (!$settings->sms_enabled || !$settings->welcome_sms_enabled) {
            $this->fail($log, 'ارسال پیامک خوش‌آمدگویی در تنظیمات غیرفعال است.');
            return;
        }
        if (!preg_match('/^09\d{9}$/', $mobile)) {
            $this->fail($log, 'شماره موبایل مشتری معتبر نیست.');
            return;
        }
        if ($settings->sms_mode === 'direct' && trim($message) === '') {
            $this->fail($log, 'متن پیامک خوش‌آمدگویی خالی است.');
            return;
        }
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

    private function createLog(Customer $customer, string $mobile, string $message): ?SmsLog
    {
        try {
            return SmsLog::query()->create([
                'customer_id' => $customer->id,
                'mobile' => $mobile,
                'message' => $message,
                'sms_type' => 'welcome',
                'status' => 'pending',
                'provider' => '1b1',
                'sent_by' => $customer->created_by,
            ]);
        } catch (Throwable $e) {
            Log::error('Welcome SMS log was not created', [
                'customer_id' => $customer->id,
                'reason' => $e->getMessage(),
            ]);
            return null;
        }
    }

    private function fail(SmsLog $log, string $reason): void
    {
        $log->update(['status' => 'failed', 'provider_error' => $reason]);
        Log::notice('Welcome SMS skipped', ['sms_log_id' => $log->id, 'reason' => $reason]);
    }
}

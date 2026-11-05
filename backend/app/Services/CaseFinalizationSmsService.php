<?php

namespace App\Services;

use App\Models\CustomerCase;
use App\Models\SmsLog;
use App\Models\SmsSetting;
use Illuminate\Support\Facades\Log;
use Throwable;

/** Sends the configured after-call pattern once a customer case becomes final. */
class CaseFinalizationSmsService
{
    public const VARIABLES = [
        ...WelcomeSmsService::VARIABLES,
        'services', 'service_names', 'service_count',
        // Kept as aliases so previously saved after-call templates remain valid.
        'call_number', 'call_date', 'call_time', 'call_duration', 'call_type', 'call_status', 'extension',
        'case_number', 'case_date', 'admission_type', 'mission_date', 'contact_time', 'action_time',
        'subscription_code', 'caller_name', 'mission_type', 'shift', 'admission_responsible',
        'national_code', 'postal_code', 'address', 'gender', 'age', 'medical_history',
        'vehicle', 'start_km', 'end_km', 'driver_name', 'doctor_name', 'nurse_name',
        'mission_report', 'equipment_materials', 'final_amount', 'remaining_amount', 'discount',
        'received_amount', 'other_costs', 'receipt_type', 'total_amount', 'payment_method',
        'mission_end_time', 'mission_end_date', 'doctor_recommendations', 'receiver_after_mission',
        'finalized_at',
    ];

    public function __construct(private readonly SmsHubService $provider) {}

    public function send(CustomerCase $case): void
    {
        $settings = SmsSetting::query()->first();
        if (!$settings?->sms_enabled || !$settings->after_call_sms_enabled) return;

        $case->loadMissing(['customer', 'services']);
        $mobile = SmsHubService::normalizeMobile((string) $case->customer?->mobile);
        if (!preg_match('/^09\d{9}$/', $mobile)) {
            Log::notice('Final-case SMS skipped: customer has no valid mobile', ['case_id' => $case->id]);
            return;
        }

        $eventKey = 'case_finalized:' . $case->id;
        if (SmsLog::query()->where('event_key', $eventKey)->exists()) return;

        $variables = self::variables($case, $mobile);
        $template = trim((string) ($settings->sms_mode === 'direct'
            ? ($settings->direct_after_call_sms_template ?: $settings->after_call_sms_template)
            : ($settings->after_call_sms_template ?: $settings->direct_after_call_sms_template)));
        if ($settings->sms_mode === 'direct' && $template === '') {
            Log::notice('Final-case SMS skipped: direct template is empty', ['case_id' => $case->id]);
            return;
        }
        $message = self::render($template, $variables);

        try {
            $log = SmsLog::query()->create([
                'event_key' => $eventKey,
                'customer_id' => $case->customer_id,
                'mobile' => $mobile,
                'message' => SmsHubService::withRequiredFooter($message),
                'sms_type' => 'after_call',
                'status' => 'pending',
                'provider' => '1b1',
            ]);
        } catch (Throwable $e) {
            Log::notice('Final-case SMS log was not created', ['case_id' => $case->id, 'reason' => $e->getMessage()]);
            return;
        }

        try {
            $id = $this->provider->send($settings, 'after_call', $mobile, $message, $variables);
            $log->update(['status' => 'sent', 'provider_message_id' => $id, 'sent_at' => now()]);
        } catch (Throwable $e) {
            $log->update([
                'status' => 'failed',
                'provider_error' => $e->getMessage(),
                'provider_error_code' => $e instanceof SmsHubException ? $e->providerCode : null,
            ]);
            Log::warning('Final-case SMS failed', ['case_id' => $case->id, 'sms_log_id' => $log->id, 'reason' => $e->getMessage()]);
        }
    }

    public static function variables(CustomerCase $case, string $mobile): array
    {
        $services = $case->services->pluck('name')->filter()->values()->all();
        $customer = $case->customer;
        $values = WelcomeSmsService::customerVariables($customer, $mobile);
        foreach (self::VARIABLES as $name) {
            if (!array_key_exists($name, $values)) $values[$name] = '';
        }
        $values['services'] = implode('، ', $services);
        $values['service_names'] = $values['services'];
        $values['service_count'] = (string) count($services);

        foreach ([
            'case_number', 'admission_type', 'subscription_code', 'caller_name', 'mission_type', 'shift',
            'admission_responsible', 'national_code', 'postal_code', 'address', 'gender', 'age', 'medical_history',
            'vehicle', 'start_km', 'end_km', 'driver_name', 'doctor_name', 'nurse_name', 'mission_report',
            'equipment_materials', 'final_amount', 'remaining_amount', 'discount', 'received_amount', 'other_costs',
            'receipt_type', 'total_amount', 'payment_method', 'doctor_recommendations', 'receiver_after_mission',
        ] as $field) {
            $values[$field] = (string) ($case->{$field} ?? '');
        }
        foreach (['case_date', 'mission_date', 'mission_end_date'] as $field) {
            $values[$field] = $case->{$field}?->format('Y/m/d') ?? '';
        }
        foreach (['contact_time', 'action_time', 'mission_end_time'] as $field) {
            $values[$field] = $case->{$field} ? substr((string) $case->{$field}, 0, 5) : '';
        }
        $values['call_number'] = $mobile;
        $values['call_date'] = $values['case_date'];
        $values['call_time'] = $values['contact_time'];
        $values['call_duration'] = '';
        $values['call_type'] = '';
        $values['call_status'] = '';
        $values['extension'] = '';
        $values['finalized_at'] = $case->finalized_at?->copy()->timezone('Asia/Tehran')->format('Y/m/d H:i') ?? '';

        return $values;
    }

    public static function render(string $template, array $variables): string
    {
        $replacements = [];
        foreach ($variables as $name => $value) $replacements['{' . $name . '}'] = (string) $value;
        return trim(strtr($template, $replacements));
    }
}

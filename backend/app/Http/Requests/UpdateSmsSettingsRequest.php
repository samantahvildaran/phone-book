<?php

namespace App\Http\Requests;

use App\Models\SmsSetting;
use App\Services\CaseFinalizationSmsService;
use App\Services\WelcomeSmsService;
use App\Services\SmsHubService;
use Illuminate\Foundation\Http\FormRequest;

class UpdateSmsSettingsRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $fields = [];

        foreach (['sms_enabled', 'welcome_sms_enabled', 'after_call_sms_enabled'] as $key) {
            $fields[$key] = filter_var($this->input($key), FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);
        }
        $fields['sms_mode'] = in_array($this->input('sms_mode'), ['pattern', 'direct'], true)
            ? $this->input('sms_mode') : 'direct';

        foreach ([
            'api_base_url',
            'api_username',
            'api_token',
            'source_address_mode',
            'source_address',
            'public_source_address',
            'dedicated_source_address',
            'welcome_sms_template',
            'direct_welcome_sms_template',
            'after_call_sms_template',
            'direct_after_call_sms_template',
            'welcome_pattern_code',
            'after_call_pattern_code',
            'manual_pattern_code',
            'campaign_pattern_code',
        ] as $key) {
            $fields[$key] = trim((string) $this->input($key, ''));
        }

        $fields['source_address_mode'] = in_array($fields['source_address_mode'], ['default', 'custom'], true)
            ? $fields['source_address_mode']
            : 'default';
        // 1b1 has one official REST endpoint for this integration.
        $fields['api_base_url'] = rtrim($fields['api_base_url'] ?: SmsHubService::DEFAULT_BASE_URL, '/');
        $fields['api_timeout'] = (int) ($this->input('api_timeout') ?: 15);
        $fields['welcome_pattern_variables'] = implode(',', $this->extractVariables(
            (string) $this->input('welcome_pattern_variables', ''),
            WelcomeSmsService::VARIABLES,
        ));
        $fields['after_call_pattern_variables'] = implode(',', $this->extractVariables(
            (string) $this->input('after_call_pattern_variables', ''),
            CaseFinalizationSmsService::VARIABLES,
        ));
        $fields['manual_pattern_variables'] = 'message';
        $fields['campaign_pattern_variables'] = 'message';

        $this->merge($fields);
    }

    public function rules(): array
    {
        return [
            'sms_enabled' => ['required', 'boolean'],
            'sms_mode' => ['required', 'in:pattern,direct'],
            'welcome_sms_enabled' => ['required', 'boolean'],
            'after_call_sms_enabled' => ['required', 'boolean'],
            'api_username' => ['nullable', 'string', 'max:190'],
            'api_token' => ['nullable', 'string', 'max:2000'],
            'api_password' => ['nullable', 'string', 'max:2000'],
            'api_base_url' => ['required', 'url', 'max:255', function ($attribute, $value, $fail) {
                $host = parse_url((string) $value, PHP_URL_HOST);
                if ($host !== 'smsapi.1b1.ir' || parse_url((string) $value, PHP_URL_SCHEME) !== 'https') {
                    $fail('آدرس اتصال باید HTTPS و متعلق به smsapi.1b1.ir باشد.');
                }
            }],
            'api_timeout' => ['required', 'integer', 'min:1', 'max:120'],
            'source_address_mode' => ['required', 'in:default,custom'],
            'source_address' => ['nullable', 'string', 'max:30', 'regex:/^[0-9+]+$/'],
            'public_source_address' => ['nullable', 'string', 'max:30', 'regex:/^[0-9+]+$/'],
            'dedicated_source_address' => ['nullable', 'string', 'max:30', 'regex:/^[0-9+]+$/'],
            'welcome_sms_template' => ['nullable', 'string', 'max:1000'],
            'direct_welcome_sms_template' => ['nullable', 'string', 'max:1000'],
            'after_call_sms_template' => ['nullable', 'string', 'max:1000'],
            'direct_after_call_sms_template' => ['nullable', 'string', 'max:1000'],
            'welcome_pattern_code' => ['nullable', 'regex:/^[0-9]*$/', 'max:30'],
            'after_call_pattern_code' => ['nullable', 'regex:/^[0-9]*$/', 'max:30'],
            'manual_pattern_code' => ['nullable', 'regex:/^[0-9]*$/', 'max:30'],
            'campaign_pattern_code' => ['nullable', 'regex:/^[0-9]*$/', 'max:30'],
            'welcome_pattern_variables' => ['nullable', 'string', 'max:255'],
            'after_call_pattern_variables' => ['nullable', 'string', 'max:255'],
            'manual_pattern_variables' => ['nullable', 'string', 'max:255'],
            'campaign_pattern_variables' => ['nullable', 'string', 'max:255'],
        ];
    }

    public function withValidator($validator): void
    {
        $validator->after(function ($validator) {
            $enabled = filter_var($this->input('sms_enabled'), FILTER_VALIDATE_BOOLEAN);
            if (!$enabled) {
                return;
            }

            $hasPassword = $this->filled('api_password') || (bool) SmsSetting::query()->first()?->api_password;
            if (!$this->filled('api_username')) {
                $validator->errors()->add('api_username', 'API Key سامانه 1b1 را وارد کنید.');
            }
            if (!$hasPassword) {
                $validator->errors()->add('api_password', 'Password سامانه 1b1 را وارد کنید.');
            }

            $public = trim((string) $this->input('public_source_address', ''));
            $dedicated = trim((string) $this->input('dedicated_source_address', ''));
            $legacy = trim((string) $this->input('source_address', ''));
            if ($public === '' && $legacy !== '') {
                $public = $legacy;
            }

            if ($public === '' && $dedicated === '') {
                $validator->errors()->add('public_source_address', 'حداقل یکی از شماره‌های عمومی یا اختصاصی را وارد کنید.');
            }
            if ($this->input('sms_mode') === 'direct' && $public === '') {
                $validator->errors()->add('public_source_address', 'برای ارسال مستقیم، شمارهٔ عمومی الزامی است.');
            }
            if ($this->input('sms_mode') === 'pattern' && !$this->filled('manual_pattern_code')) {
                $validator->errors()->add('manual_pattern_code', 'کد پترن ارسال تکی را وارد کنید.');
            }

            // 1b1 receives the fully rendered local template; no provider bodyId is required.
            return;

        });
    }

    public function messages(): array
    {
        return [
            'api_timeout.min' => 'مهلت اتصال باید حداقل یک ثانیه باشد.',
            'api_timeout.max' => 'مهلت اتصال نباید بیشتر از ۱۲۰ ثانیه باشد.',
            'api_base_url.required' => 'آدرس API الزامی است.',
            'api_base_url.url' => 'آدرس API معتبر نیست.',
            'source_address.regex' => 'شماره ارسال فقط باید شامل عدد یا + باشد.',
            '*.regex' => 'کد پترن باید عددی باشد.',
        ];
    }

    /**
     * @param string[] $allowed
     * @return string[]
     */
    private function extractVariables(string $template, array $allowed): array
    {
        preg_match_all('/(?:\{([a-z_]+)\}|(?:^|,)\s*([a-z_]+)\s*(?=,|$))/', $template, $matches);
        $ordered = [];

        foreach (array_merge($matches[1] ?? [], $matches[2] ?? []) as $name) {
            if (!in_array($name, $allowed, true) || in_array($name, $ordered, true)) {
                continue;
            }
            $ordered[] = $name;
        }

        return $ordered;
    }
}

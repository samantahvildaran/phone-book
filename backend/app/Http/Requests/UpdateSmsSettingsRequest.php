<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdateSmsSettingsRequest extends FormRequest
{
  public function authorize(): bool
  {
    return true;
  }

  protected function prepareForValidation(): void
  {
    $this->merge([
      'welcome_sms_enabled' => filter_var($this->input('welcome_sms_enabled'), FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE),
      'after_call_sms_enabled' => filter_var($this->input('after_call_sms_enabled'), FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE),
      'pattern_code' => $this->filled('pattern_code')
        ? trim((string) $this->input('pattern_code'))
        : null,
    ]);
  }

  public function rules(): array
  {
    return [
      'welcome_sms_enabled' => ['required', 'boolean'],
      'after_call_sms_enabled' => ['required', 'boolean'],
      'pattern_code' => ['nullable', 'string', 'max:255'],
    ];
  }

  public function messages(): array
  {
    return [
      'welcome_sms_enabled.required' => 'وضعیت پیامک خوش‌آمدگویی الزامی است.',
      'welcome_sms_enabled.boolean' => 'مقدار پیامک خوش‌آمدگویی معتبر نیست.',

      'after_call_sms_enabled.required' => 'وضعیت پیامک پس از تماس الزامی است.',
      'after_call_sms_enabled.boolean' => 'مقدار پیامک پس از تماس معتبر نیست.',

      'pattern_code.string' => 'کد پترن معتبر نیست.',
      'pattern_code.max' => 'کد پترن نباید بیشتر از ۲۵۵ کاراکتر باشد.',
    ];
  }
}
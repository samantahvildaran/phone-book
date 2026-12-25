<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use App\Services\SmsHubService;

class SendSmsRequest extends FormRequest
{
  public function authorize(): bool
  {
    return true;
  }

  protected function prepareForValidation(): void
  {
    $this->merge([
      'customer_id' => $this->filled('customer_id')
        ? (int) $this->input('customer_id')
        : null,

      'mobile' => $this->filled('mobile')
        ? $this->normalizeMobile((string) $this->input('mobile'))
        : null,

      'message' => $this->filled('message')
        ? trim((string) $this->input('message'))
        : null,
    ]);
  }

  private function normalizeMobile(string $mobile): string
  {
    return SmsHubService::normalizeMobile($mobile);
  }

  public function rules(): array
  {
    return [
      'customer_id' => ['nullable', 'integer', 'exists:customers,id'],
      'mobile' => ['required', 'string', 'regex:/^09[0-9]{9}$/'],
      'message' => ['required', 'string', 'max:1000'],
    ];
  }

  public function messages(): array
  {
    return [
      'customer_id.integer' => 'شناسه مشتری معتبر نیست.',
      'customer_id.exists' => 'مشتری انتخاب‌شده معتبر نیست.',

      'mobile.required' => 'شماره همراه الزامی است.',
      'mobile.string' => 'شماره همراه معتبر نیست.',
      'mobile.regex' => 'شماره همراه باید ۱۱ رقم و با 09 شروع شود (مثال: 09120000000).',

      'message.required' => 'متن پیامک الزامی است.',
      'message.string' => 'متن پیامک معتبر نیست.',
      'message.max' => 'متن پیامک نباید بیشتر از ۱۰۰۰ کاراکتر باشد.',
    ];
  }
}
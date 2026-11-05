<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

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
    $mobile = trim($mobile);

    $mobile = strtr($mobile, [
      '۰' => '0',
      '۱' => '1',
      '۲' => '2',
      '۳' => '3',
      '۴' => '4',
      '۵' => '5',
      '۶' => '6',
      '۷' => '7',
      '۸' => '8',
      '۹' => '9',
      '٠' => '0',
      '١' => '1',
      '٢' => '2',
      '٣' => '3',
      '٤' => '4',
      '٥' => '5',
      '٦' => '6',
      '٧' => '7',
      '٨' => '8',
      '٩' => '9',
    ]);

    $mobile = preg_replace('/\D+/', '', $mobile) ?? $mobile;

    // +98 / 98 / 0098 -> 09xxxxxxxxx
    if (preg_match('/^989\d{9}$/', $mobile)) {
      return '0' . substr($mobile, 2);
    }

    if (preg_match('/^00989\d{9}$/', $mobile)) {
      return '0' . substr($mobile, 4);
    }

    // Legacy stored format:
    // 909107860475 -> 09107860475
    if (preg_match('/^9\d{11}$/', $mobile)) {
      return substr($mobile, 1);
    }

    // 9xxxxxxxxx -> 09xxxxxxxxx
    if (preg_match('/^9\d{9}$/', $mobile)) {
      return '0' . $mobile;
    }

    return $mobile;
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
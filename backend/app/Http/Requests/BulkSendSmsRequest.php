<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class BulkSendSmsRequest extends FormRequest
{
  public function authorize(): bool
  {
    return true;
  }

  protected function prepareForValidation(): void
  {
    $this->merge([
      'target_group' => $this->filled('target_group')
        ? trim((string) $this->input('target_group'))
        : null,

      'message' => $this->filled('message')
        ? trim((string) $this->input('message'))
        : null,
    ]);
  }

  public function rules(): array
  {
    return [
      'target_group' => [
        'required',
        'string',
        'in:gold,silver,bronze,new_customers_this_month,inactive_for_6_months',
      ],
      'message' => ['required', 'string', 'max:1000'],
    ];
  }

  public function messages(): array
  {
    return [
      'target_group.required' => 'گروه هدف الزامی است.',
      'target_group.in' => 'گروه هدف معتبر نیست.',

      'message.required' => 'متن پیامک الزامی است.',
      'message.string' => 'متن پیامک معتبر نیست.',
      'message.max' => 'متن پیامک نباید بیشتر از ۱۰۰۰ کاراکتر باشد.',
    ];
  }
}
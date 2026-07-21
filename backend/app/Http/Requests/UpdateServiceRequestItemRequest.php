<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateServiceRequestItemRequest extends FormRequest
{
  public function authorize(): bool
  {
    return true;
  }

  protected function prepareForValidation(): void
  {
    $requestedAt = $this->input('requested_at');

    if (is_string($requestedAt)) {
      $requestedAt = trim($requestedAt);
    }

    $this->merge([
      'customer_id' => $this->filled('customer_id')
        ? (int) $this->input('customer_id')
        : null,

      'service_id' => $this->filled('service_id')
        ? (int) $this->input('service_id')
        : null,

      'caller_number' => $this->filled('caller_number')
        ? trim((string) $this->input('caller_number'))
        : null,

      'requested_at' => $requestedAt ?: now()->toDateTimeString(),

      'status' => $this->filled('status')
        ? trim((string) $this->input('status'))
        : 'pending',

      'description' => $this->filled('description')
        ? trim((string) $this->input('description'))
        : null,
    ]);
  }

  public function rules(): array
  {
    return [
      'customer_id' => ['required', 'integer', 'exists:customers,id'],
      'service_id' => ['required', 'integer', 'exists:services,id'],
      'caller_number' => ['nullable', 'string', 'max:20'],
      'requested_at' => ['required', 'date'],
      'status' => ['required', 'string', Rule::in([
        'pending',
        'in_progress',
        'done',
        'completed',
        'cancelled',
        'canceled',
      ])],
      'description' => ['nullable', 'string'],
    ];
  }

  public function messages(): array
  {
    return [
      'customer_id.required' => 'انتخاب مشتری الزامی است.',
      'customer_id.integer' => 'شناسه مشتری معتبر نیست.',
      'customer_id.exists' => 'مشتری انتخاب‌شده معتبر نیست.',

      'service_id.required' => 'انتخاب خدمت الزامی است.',
      'service_id.integer' => 'شناسه خدمت معتبر نیست.',
      'service_id.exists' => 'خدمت انتخاب‌شده معتبر نیست.',

      'caller_number.string' => 'شماره تماس باید متنی باشد.',
      'caller_number.max' => 'شماره تماس نباید بیشتر از ۲۰ کاراکتر باشد.',

      'requested_at.required' => 'تاریخ درخواست الزامی است.',
      'requested_at.date' => 'تاریخ درخواست معتبر نیست.',

      'status.required' => 'وضعیت درخواست الزامی است.',
      'status.string' => 'وضعیت درخواست معتبر نیست.',
      'status.in' => 'وضعیت درخواست معتبر نیست.',

      'description.string' => 'توضیحات باید متنی باشد.',
    ];
  }
}
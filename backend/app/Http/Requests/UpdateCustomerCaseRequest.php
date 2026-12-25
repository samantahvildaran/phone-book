<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateCustomerCaseRequest extends FormRequest
{
  public function authorize(): bool
  {
    return true;
  }

  protected function prepareForValidation(): void
  {
    $textFields = [
      'case_number',
      'admission_type',
      'subscription_code',
      'caller_name',
      'mission_type',
      'shift',
      'admission_responsible',
      'national_code',
      'postal_code',
      'address',
      'gender',
      'medical_history',
      'vehicle',
      'driver_name',
      'doctor_name',
      'nurse_name',
      'mission_report',
      'equipment_materials',
      'receipt_type',
      'payment_method',
      'doctor_recommendations',
      'receiver_after_mission',
    ];

    $normalized = [];

    foreach ($textFields as $field) {
      $normalized[$field] = $this->filled($field)
        ? trim((string) $this->input($field))
        : null;
    }

    $this->merge($normalized);
  }

  public function rules(): array
  {
    $customerCase = $this->route('customerCase');
    $caseId = is_object($customerCase) ? $customerCase->id : $customerCase;

    return [
      'customer_id' => ['required', 'integer', 'exists:customers,id'],
      'service_ids' => ['nullable', 'array'],
      'service_ids.*' => ['integer', 'distinct', 'exists:services,id'],

      'case_number' => [
        'nullable',
        'string',
        'max:50',
        'regex:/^\d+$/',
        Rule::unique('customer_cases', 'case_number')->ignore($caseId),
      ],
      'case_date' => ['nullable', 'date'],
      'admission_type' => ['nullable', 'string', 'max:100'],
      'mission_date' => ['nullable', 'date'],
      'contact_time' => ['nullable', 'date_format:H:i'],
      'action_time' => ['nullable', 'date_format:H:i'],
      'subscription_code' => ['nullable', 'string', 'max:100'],
      'caller_name' => ['nullable', 'string', 'max:255'],
      'mission_type' => ['nullable', 'string', 'max:100'],
      'shift' => ['nullable', 'string', 'max:100'],
      'admission_responsible' => ['nullable', 'string', 'max:255'],

      'national_code' => ['nullable', 'string', 'max:20', 'regex:/^\d+$/'],
      'postal_code' => ['nullable', 'string', 'max:20', 'regex:/^\d+$/'],
      'address' => ['nullable', 'string'],
      'gender' => ['nullable', Rule::in(['male', 'female'])],
      'age' => ['nullable', 'integer', 'min:0', 'max:150'],
      'medical_history' => ['nullable', 'string'],

      'vehicle' => ['nullable', 'string', 'max:255'],
      'start_km' => ['nullable', 'numeric', 'min:0'],
      'end_km' => ['nullable', 'numeric', 'min:0'],
      'driver_name' => ['nullable', 'string', 'max:255'],
      'doctor_name' => ['nullable', 'string', 'max:255'],
      'nurse_name' => ['nullable', 'string', 'max:255'],

      'mission_report' => ['nullable', 'string'],
      'equipment_materials' => ['nullable', 'string'],

      'final_amount' => ['nullable', 'numeric', 'min:0'],
      'remaining_amount' => ['nullable', 'numeric', 'min:0'],
      'discount' => ['nullable', 'numeric', 'min:0'],
      'received_amount' => ['nullable', 'numeric', 'min:0'],
      'other_costs' => ['nullable', 'numeric', 'min:0'],
      'receipt_type' => ['nullable', 'string', 'max:100'],
      'total_amount' => ['nullable', 'numeric', 'min:0'],
      'payment_method' => ['nullable', Rule::in(['cash', 'check', 'card_reader', 'bank_transfer', 'debt'])],

      'mission_end_time' => ['nullable', 'date_format:H:i'],
      'mission_end_date' => ['nullable', 'date'],
      'doctor_recommendations' => ['nullable', 'string'],
      'receiver_after_mission' => ['nullable', 'string', 'max:255'],
    ];
  }

  public function messages(): array
  {
    return [
      'customer_id.required' => 'انتخاب مشتری الزامی است.',
      'customer_id.exists' => 'مشتری انتخاب‌شده معتبر نیست.',
      'service_ids.*.exists' => 'یکی از خدمات انتخاب‌شده معتبر نیست.',
      'case_number.regex' => 'شماره پرونده باید فقط شامل عدد باشد.',
      'case_number.unique' => 'این شماره پرونده قبلاً ثبت شده است.',
      'national_code.regex' => 'کد ملی باید فقط شامل عدد باشد.',
      'postal_code.regex' => 'کد پستی باید فقط شامل عدد باشد.',
      'age.integer' => 'سن باید عدد صحیح باشد.',
      'age.max' => 'سن واردشده معتبر نیست.',
      'start_km.numeric' => 'کیلومتر شروع باید عددی باشد.',
      'end_km.numeric' => 'کیلومتر پایان باید عددی باشد.',
      'final_amount.numeric' => 'مبلغ نهایی باید عددی باشد.',
      'remaining_amount.numeric' => 'مبلغ مانده باید عددی باشد.',
      'discount.numeric' => 'تخفیف باید عددی باشد.',
      'received_amount.numeric' => 'مبلغ دریافتی باید عددی باشد.',
      'other_costs.numeric' => 'سایر هزینه‌ها باید عددی باشد.',
      'total_amount.numeric' => 'جمع باید عددی باشد.',
      'contact_time.date_format' => 'زمان تماس معتبر نیست.',
      'action_time.date_format' => 'زمان اقدام معتبر نیست.',
      'mission_end_time.date_format' => 'زمان پایان مأموریت معتبر نیست.',
    ];
  }
}

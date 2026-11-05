<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateCustomerRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'first_name' => $this->filled('first_name') ? trim((string) $this->input('first_name')) : null,
            'last_name' => $this->filled('last_name') ? trim((string) $this->input('last_name')) : null,
            'company' => $this->filled('company') ? trim((string) $this->input('company')) : null,
            'email' => $this->filled('email') ? trim((string) $this->input('email')) : null,
            'mobile' => $this->filled('mobile') ? $this->normalizeMobileForStorage((string) $this->input('mobile')) : null,
            'phone' => $this->filled('phone') ? trim((string) $this->input('phone')) : null,
            'acquaintance_type' => $this->filled('acquaintance_type') ? trim((string) $this->input('acquaintance_type')) : null,
            'national_code' => $this->filled('national_code') ? trim((string) $this->input('national_code')) : null,
            'postal_code' => $this->filled('postal_code') ? trim((string) $this->input('postal_code')) : null,
            'address' => $this->filled('address') ? trim((string) $this->input('address')) : null,
            'birth_date' => $this->filled('birth_date') ? $this->input('birth_date') : null,
            'first_purchase_date' => $this->filled('first_purchase_date') ? $this->input('first_purchase_date') : null,
            'first_service_date' => $this->filled('first_service_date') ? $this->input('first_service_date') : null,
            'customer_type' => $this->filled('customer_type') ? $this->input('customer_type') : 'bronze',
            'description' => $this->filled('description') ? trim((string) $this->input('description')) : null,
        ]);
    }

    private function normalizeMobileForStorage(string $mobile): string
    {
        $mobile = strtr(trim($mobile), ['۰'=>'0','۱'=>'1','۲'=>'2','۳'=>'3','۴'=>'4','۵'=>'5','۶'=>'6','۷'=>'7','۸'=>'8','۹'=>'9']);
        $mobile = preg_replace('/\D+/', '', $mobile) ?? '';
        return str_starts_with($mobile, '9') ? $mobile : '9' . $mobile;
    }

    public function rules(): array
    {
        $customer = $this->route('customer');
        $customerId = is_object($customer) ? $customer->id : $customer;

        return [
            'first_name' => ['required', 'string', 'max:100'],
            'last_name' => ['nullable', 'string', 'max:100'],
            'company' => ['nullable', 'string', 'max:255'],
            'email' => ['nullable', 'email', 'max:255'],
            'mobile' => ['required', 'string', 'regex:/^9(?:\\d{9}|09\\d{9})$/', Rule::unique('customers', 'mobile')->ignore($customerId)],
            'phone' => ['nullable', 'string', 'max:20'],
            'acquaintance_type' => ['nullable', 'string', 'max:255'],
            'national_code' => ['nullable', 'string', 'max:20', 'regex:/^\d+$/'],
            'postal_code' => ['nullable', 'string', 'max:20', 'regex:/^\d+$/'],
            'address' => ['nullable', 'string'],
            'birth_date' => ['nullable', 'date'],
            'first_purchase_date' => ['nullable', 'date'],
            'first_service_date' => ['nullable', 'date'],
            'service_ids' => ['nullable', 'array', 'max:50'],
            'service_ids.*' => ['integer', 'distinct', 'exists:services,id'],
            'customer_type' => ['nullable', Rule::in(['gold', 'silver', 'bronze', 'blacklist'])],
            'description' => ['nullable', 'string'],
        ];
    }

    public function messages(): array
    {
        return [
            'first_name.required' => 'نام الزامی است.',
            'first_name.string' => 'نام باید متنی باشد.',
            'first_name.max' => 'نام نباید بیشتر از ۱۰۰ کاراکتر باشد.',
            'last_name.string' => 'نام خانوادگی باید متنی باشد.',
            'last_name.max' => 'نام خانوادگی نباید بیشتر از ۱۰۰ کاراکتر باشد.',
            'company.string' => 'نام شرکت باید متنی باشد.',
            'company.max' => 'نام شرکت نباید بیشتر از ۲۵۵ کاراکتر باشد.',
            'email.email' => 'فرمت ایمیل معتبر نیست.',
            'email.max' => 'ایمیل نباید بیشتر از ۲۵۵ کاراکتر باشد.',
            'mobile.required' => 'شماره همراه الزامی است.',
            'mobile.string' => 'شماره همراه باید متنی باشد.',
            'mobile.max' => 'شماره همراه نباید بیشتر از ۲۰ کاراکتر باشد.',
            'mobile.regex' => 'شماره همراه باید ۱۰ رقم و با 9 شروع شود (مثال: 9120000000).',
            'mobile.unique' => 'این شماره همراه قبلاً ثبت شده است.',
            'phone.string' => 'شماره تلفن باید متنی باشد.',
            'phone.max' => 'شماره تلفن نباید بیشتر از ۲۰ کاراکتر باشد.',
            'acquaintance_type.string' => 'نوع آشنایی باید متنی باشد.',
            'acquaintance_type.max' => 'نوع آشنایی نباید بیشتر از ۲۵۵ کاراکتر باشد.',
            'national_code.regex' => 'کد ملی باید فقط شامل عدد باشد.',
            'postal_code.regex' => 'کد پستی باید فقط شامل عدد باشد.',
            'address.string' => 'آدرس باید متنی باشد.',
            'birth_date.date' => 'تاریخ تولد معتبر نیست.',
            'first_purchase_date.date' => 'تاریخ اولین خرید معتبر نیست.',
            'first_service_date.date' => 'تاریخ اولین خدمات معتبر نیست.',
            'service_ids.array' => 'لیست خدمات معتبر نیست.',
            'service_ids.max' => 'حداکثر ۵۰ خدمت قابل انتخاب است.',
            'service_ids.*.integer' => 'شناسه یکی از خدمات معتبر نیست.',
            'service_ids.*.distinct' => 'خدمت تکراری در لیست انتخاب شده است.',
            'service_ids.*.exists' => 'یکی از خدمات انتخاب‌شده معتبر نیست.',
            'customer_type.in' => 'نوع مشتری معتبر نیست.',
            'description.string' => 'توضیحات باید متنی باشد.',
        ];
    }
}

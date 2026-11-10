<?php

namespace App\Http\Requests;

use App\Models\CustomerPhone;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Support\Facades\DB;

class QuickStoreCustomerRequest extends FormRequest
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
            'gender' => $this->filled('gender') ? $this->input('gender') : 'male',
            'mobile' => $this->filled('mobile') ? CustomerPhone::forStorage($this->input('mobile')) : null,
            'phone' => $this->filled('phone') ? trim((string) $this->input('phone')) : null,
            'email' => $this->filled('email') ? trim((string) $this->input('email')) : null,
            'company' => $this->filled('company') ? trim((string) $this->input('company')) : null,
            'customer_type' => $this->filled('customer_type') ? $this->input('customer_type') : 'bronze',
            'description' => $this->filled('description') ? trim((string) $this->input('description')) : null,
        ]);
    }

    public function rules(): array
    {
        return [
            'first_name' => ['required', 'string', 'max:100'],
            'last_name' => ['nullable', 'string', 'max:100'],
            'gender' => ['required', Rule::in(['male', 'female'])],
            'mobile' => [
                'required',
                'bail',
                'string',
                'max:20',
                'regex:/^[0-9]+$/D',
                function (string $attribute, mixed $value, \Closure $fail): void {
                    if (DB::table('customers')->whereIn('mobile', CustomerPhone::variants($value))->exists()) {
                        $fail('این شماره تماس قبلاً ثبت شده است.');
                    }
                },
            ],
            'phone' => ['nullable', 'string', 'max:20'],
            'email' => ['nullable', 'email', 'max:255'],
            'company' => ['nullable', 'string', 'max:255'],
            'customer_type' => ['nullable', Rule::in(['gold', 'silver', 'bronze', 'blacklist'])],
            'description' => ['nullable', 'string', 'max:5000'],
            'incoming_call_id' => ['nullable', 'string', 'max:100'],
            'service_ids' => ['nullable', 'array', 'max:50'],
            'service_ids.*' => ['integer', 'distinct', Rule::exists('services', 'id')->where('is_active', true)],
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
            'gender.in' => 'جنسیت انتخاب‌شده معتبر نیست.',
            'gender.required' => 'جنسیت الزامی است.',
            'mobile.required' => 'شماره تماس الزامی است.',
            'mobile.string' => 'شماره تماس باید متنی باشد.',
            'mobile.max' => 'شماره تماس نباید بیشتر از ۲۰ کاراکتر باشد.',
            'mobile.regex' => 'شماره تماس باید فقط شامل ارقام باشد.',
            'mobile.unique' => 'این شماره تماس قبلاً ثبت شده است.',
            'phone.string' => 'شماره تلفن باید متنی باشد.',
            'phone.max' => 'شماره تلفن نباید بیشتر از ۲۰ کاراکتر باشد.',
            'email.email' => 'فرمت ایمیل معتبر نیست.',
            'email.max' => 'ایمیل نباید بیشتر از ۲۵۵ کاراکتر باشد.',
            'company.string' => 'نام شرکت باید متنی باشد.',
            'company.max' => 'نام شرکت نباید بیشتر از ۲۵۵ کاراکتر باشد.',
            'customer_type.in' => 'نوع مشتری معتبر نیست.',
            'description.string' => 'توضیحات باید متنی باشد.',
            'description.max' => 'توضیحات نباید بیشتر از ۵۰۰۰ کاراکتر باشد.',
            'service_ids.array' => 'لیست خدمات معتبر نیست.',
            'service_ids.max' => 'حداکثر ۵۰ خدمت قابل انتخاب است.',
            'service_ids.*.integer' => 'شناسه یکی از خدمات معتبر نیست.',
            'service_ids.*.distinct' => 'خدمت تکراری در لیست انتخاب شده است.',
            'service_ids.*.exists' => 'یکی از خدمات انتخاب‌شده معتبر نیست.',
        ];
    }
}

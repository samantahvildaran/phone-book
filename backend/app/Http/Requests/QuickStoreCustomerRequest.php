<?php

namespace App\Http\Requests;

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
            'mobile' => $this->filled('mobile') ? $this->normalizeMobileForAsterisk((string) $this->input('mobile')) : null,
            'phone' => $this->filled('phone') ? trim((string) $this->input('phone')) : null,
            'email' => $this->filled('email') ? trim((string) $this->input('email')) : null,
            'company' => $this->filled('company') ? trim((string) $this->input('company')) : null,
            'customer_type' => $this->filled('customer_type') ? $this->input('customer_type') : 'bronze',
            'description' => $this->filled('description') ? trim((string) $this->input('description')) : null,
        ]);
    }

    /** Store mobile numbers with one leading 9; sending normalizes them separately. */
    private function normalizeMobileForAsterisk(string $mobile): string
    {
        $mobile = strtr(trim($mobile), [
            '۰' => '0', '۱' => '1', '۲' => '2', '۳' => '3', '۴' => '4',
            '۵' => '5', '۶' => '6', '۷' => '7', '۸' => '8', '۹' => '9',
            '٠' => '0', '١' => '1', '٢' => '2', '٣' => '3', '٤' => '4',
            '٥' => '5', '٦' => '6', '٧' => '7', '٨' => '8', '٩' => '9',
        ]);
        $mobile = preg_replace('/[\s\-()]+/u', '', $mobile) ?? $mobile;

        return str_starts_with($mobile, '9') ? $mobile : '9' . $mobile;
    }

    public function rules(): array
    {
        return [
            'first_name' => ['required', 'string', 'max:100'],
            'last_name' => ['nullable', 'string', 'max:100'],
            'mobile' => [
                'required',
                'string',
                'regex:/^9(?:\d{9}|09\d{9})$/',
                function (string $attribute, mixed $value, \Closure $fail): void {
                    if (!is_string($value) || !preg_match('/^9(?:\d{9}|09\d{9})$/', $value)) {
                        return;
                    }

                    // Also reject duplicates saved in pre-Asterisk formats.
                    $variants = [
                        $value,
                        substr($value, 1),
                        substr($value, 2),
                        '98' . substr($value, 2),
                        '0098' . substr($value, 2),
                    ];

                    if (DB::table('customers')->whereIn('mobile', $variants)->exists()) {
                        $fail('این شماره همراه قبلاً ثبت شده است.');
                    }
                },
            ],
            'phone' => ['nullable', 'string', 'max:20'],
            'email' => ['nullable', 'email', 'max:255'],
            'company' => ['nullable', 'string', 'max:255'],
            'customer_type' => ['nullable', Rule::in(['gold', 'silver', 'bronze', 'blacklist'])],
            'description' => ['nullable', 'string', 'max:5000'],
            'service_ids' => ['nullable', 'array', 'max:50'],
            'service_ids.*' => ['integer', 'distinct', 'exists:services,id'],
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
            'mobile.required' => 'شماره همراه الزامی است.',
            'mobile.string' => 'شماره همراه باید متنی باشد.',
            'mobile.max' => 'شماره همراه نباید بیشتر از ۲۰ کاراکتر باشد.',
            'mobile.regex' => 'شماره همراه معتبر نیست. مثال شماره با پیش‌شماره Asterisk: 909120000000',
            'mobile.unique' => 'این شماره همراه قبلاً ثبت شده است.',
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

<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StorePersonnelRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'full_name' => trim((string) $this->input('full_name', '')),
            'phone' => trim((string) $this->input('phone', '')),
            'position' => trim((string) $this->input('position', '')),
        ]);
    }

    public function rules(): array
    {
        return [
            'full_name' => ['required', 'string', 'max:255'],
            'phone' => ['required', 'string', 'max:30'],
            'position' => ['required', 'string', 'max:255'],
        ];
    }

    public function messages(): array
    {
        return [
            'full_name.required' => 'نام و نام خانوادگی پرسنل الزامی است.',
            'full_name.max' => 'نام و نام خانوادگی پرسنل نباید بیشتر از ۲۵۵ کاراکتر باشد.',
            'phone.required' => 'شماره تلفن پرسنل الزامی است.',
            'phone.max' => 'شماره تلفن پرسنل نباید بیشتر از ۳۰ کاراکتر باشد.',
            'position.required' => 'سمت پرسنل الزامی است.',
            'position.max' => 'سمت پرسنل نباید بیشتر از ۲۵۵ کاراکتر باشد.',
        ];
    }
}

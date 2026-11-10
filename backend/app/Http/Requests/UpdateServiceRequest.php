<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateServiceRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'name' => $this->filled('name')
                ? trim((string) $this->input('name'))
                : null,

            'description' => $this->filled('description')
                ? trim((string) $this->input('description'))
                : null,

            'is_active' => $this->has('is_active')
                ? filter_var($this->input('is_active'), FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE)
                : true,
        ]);
    }

    public function rules(): array
    {
        $service = $this->route('service');
        $serviceId = is_object($service) ? $service->id : $service;

        return [
            'name' => [
                'required',
                'string',
                'max:255',
                Rule::unique('services', 'name')->ignore($serviceId),
            ],
            'description' => ['nullable', 'string'],
            'personnel_id' => ['nullable', 'integer', 'exists:personnel,id'],
            'is_active' => ['nullable', 'boolean'],
        ];
    }

    public function messages(): array
    {
        return [
            'name.required' => 'نام خدمت الزامی است.',
            'name.string' => 'نام خدمت باید متنی باشد.',
            'name.max' => 'نام خدمت نباید بیشتر از ۲۵۵ کاراکتر باشد.',
            'name.unique' => 'این خدمت قبلاً ثبت شده است.',

            'description.string' => 'توضیحات باید متنی باشد.',

            'is_active.boolean' => 'وضعیت فعال بودن معتبر نیست.',
        ];
    }
}

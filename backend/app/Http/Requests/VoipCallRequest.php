<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class VoipCallRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'to' => $this->filled('to') ? trim((string) $this->input('to')) : null,
            'from' => $this->filled('from')
                ? preg_replace('/\D/', '', (string) $this->input('from'))
                : null,
        ]);
    }

    public function rules(): array
    {
        return [
            'to' => ['required', 'string', 'max:30', 'regex:/^[0-9+*#\s()-]+$/'],
            'from' => ['required', 'string', 'max:10', 'regex:/^\d+$/'],
        ];
    }

    public function messages(): array
    {
        return [
            'to.required' => 'شماره مقصد الزامی است.',
            'to.regex' => 'فرمت شماره مقصد معتبر نیست.',
            'from.required' => 'شماره داخلی الزامی است.',
            'from.regex' => 'شماره داخلی باید فقط عدد باشد.',
        ];
    }
}

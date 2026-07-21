<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class VoipLookupRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'number' => $this->filled('number')
                ? trim((string) $this->input('number'))
                : null,
        ]);
    }

    public function rules(): array
    {
        return [
            'number' => ['required', 'string', 'max:30'],
        ];
    }

    public function messages(): array
    {
        return [
            'number.required' => 'شماره تماس الزامی است.',
            'number.max' => 'شماره تماس نباید بیشتر از ۳۰ کاراکتر باشد.',
        ];
    }
}

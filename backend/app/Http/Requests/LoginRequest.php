<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class LoginRequest extends FormRequest
{
  public function authorize(): bool
  {
    return true;
  }

  public function rules(): array
  {
    return [
      'identity' => ['required', 'string', 'max:100'],
      'password' => ['required', 'string', 'max:255'],
    ];
  }

  public function messages(): array
  {
    return [
      'identity.required' => 'نام کاربری یا شماره همراه الزامی است.',
      'password.required' => 'رمز عبور الزامی است.',
    ];
  }
}
<?php

namespace App\Http\Controllers;

use App\Http\Requests\LoginRequest;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class AuthController extends Controller
{
  public function login(LoginRequest $request): JsonResponse
  {
    $identity = trim((string) $request->input('identity'));
    $password = (string) $request->input('password');

    $user = User::query()
      ->with('permission')
      ->where('username', $identity)
      ->orWhere('mobile', $identity)
      ->first();

    if (!$user || !Hash::check($password, $user->password)) {
      return response()->json([
        'success' => false,
        'message' => 'نام کاربری / شماره همراه یا رمز عبور اشتباه است.',
        'errors' => [
          'identity' => ['اطلاعات ورود صحیح نیست.'],
        ],
      ], 401);
    }

    if (!$user->has_password) {
      return response()->json([
        'success' => false,
        'message' => 'برای این کاربر رمز عبور فعال نیست.',
      ], 403);
    }

    $user->tokens()->delete();

    $token = $user->createToken('auth_token')->plainTextToken;

    return response()->json([
      'success' => true,
      'message' => 'ورود با موفقیت انجام شد.',
      'data' => [
        'token' => $token,
        'tokenType' => 'Bearer',
        'user' => [
          'id' => $user->id,
          'name' => $user->name,
          'username' => $user->username,
          'mobile' => $user->mobile,
          'email' => $user->email,
          'isAdmin' => $user->isMainAdmin(),
          'hasPassword' => (bool) $user->has_password,
          'notificationsCount' => (int) $user->notifications_count,
          'inboxCount' => (int) $user->inbox_count,
          'permission' => $user->permission ? [
            'id' => $user->permission->id,
            'name' => $user->permission->name,
            'menus' => $user->permission->menus ?? [],
          ] : null,
        ],
      ],
    ]);
  }

  public function profile(Request $request): JsonResponse
  {
    $user = $request->user()->loadMissing('permission');

    return response()->json([
      'success' => true,
      'message' => 'اطلاعات کاربر دریافت شد.',
      'data' => [
        'user' => [
          'id' => $user->id,
          'name' => $user->name,
          'username' => $user->username,
          'mobile' => $user->mobile,
          'email' => $user->email,
          'isAdmin' => $user->isMainAdmin(),
          'hasPassword' => (bool) $user->has_password,
          'notificationsCount' => (int) $user->notifications_count,
          'inboxCount' => (int) $user->inbox_count,
          'permission' => $user->permission ? [
            'id' => $user->permission->id,
            'name' => $user->permission->name,
            'menus' => $user->permission->menus ?? [],
          ] : null,
        ],
      ],
    ]);
  }

  public function changePassword(Request $request): JsonResponse
  {
    $data = $request->validate([
      'current_password' => ['required', 'string', 'max:255'],
      'new_password' => ['required', 'string', 'min:8', 'max:72', 'different:current_password'],
      'new_password_confirmation' => ['required', 'same:new_password'],
    ], [
      'current_password.required' => 'رمز عبور فعلی را وارد کنید.',
      'new_password.required' => 'رمز عبور جدید را وارد کنید.',
      'new_password.min' => 'رمز عبور جدید باید حداقل ۸ کاراکتر باشد.',
      'new_password.different' => 'رمز عبور جدید باید با رمز فعلی متفاوت باشد.',
      'new_password_confirmation.required' => 'تکرار رمز عبور جدید را وارد کنید.',
      'new_password_confirmation.same' => 'تکرار رمز عبور با رمز جدید یکسان نیست.',
    ]);

    $user = $request->user();

    if (!Hash::check($data['current_password'], $user->password)) {
      return response()->json([
        'success' => false,
        'message' => 'رمز عبور فعلی صحیح نیست.',
      ], 422);
    }

    $user->update([
      'password' => $data['new_password'],
      'has_password' => true,
    ]);

    return response()->json([
      'success' => true,
      'message' => 'رمز عبور با موفقیت تغییر کرد.',
    ]);
  }

  public function logout(Request $request): JsonResponse
  {
    $request->user()?->currentAccessToken()?->delete();

    return response()->json([
      'success' => true,
      'message' => 'خروج با موفقیت انجام شد.',
    ]);
  }
}

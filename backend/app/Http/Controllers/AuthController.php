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
          'isAdmin' => (bool) $user->is_admin,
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
          'isAdmin' => (bool) $user->is_admin,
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

  public function logout(Request $request): JsonResponse
  {
    $request->user()?->currentAccessToken()?->delete();

    return response()->json([
      'success' => true,
      'message' => 'خروج با موفقیت انجام شد.',
    ]);
  }
}
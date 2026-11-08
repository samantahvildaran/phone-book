<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Permission;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class UserController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json([
            'data' => User::query()
                ->where('username', '!=', 'admin')
                ->with('permission:id,menus')
                ->orderBy('name')
                ->get(['id', 'name', 'username', 'mobile', 'permission_id'])
                ->map(fn (User $user) => $this->userData($user)),
            'permissions' => Permission::OPTIONS,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $user = $this->save($request);

        return response()->json(['data' => $this->userData($user)], 201);
    }

    public function update(Request $request, User $user): JsonResponse
    {
        abort_if(strtolower($user->username) === 'admin', 403);

        $user = $this->save($request, $user);

        return response()->json(['data' => $this->userData($user)]);
    }

    public function destroy(Request $request, User $user): JsonResponse
    {
        abort_if(strtolower($user->username) === 'admin', 403);
        abort_if((int) $request->user()->id === (int) $user->id, 422, 'حساب کاربری فعال قابل حذف نیست.');

        DB::transaction(function () use ($user): void {
            $permission = $user->permission;

            $user->tokens()->delete();
            $user->delete();

            if ($permission && !$permission->users()->exists()) {
                $permission->delete();
            }
        });

        return response()->json([
            'success' => true,
            'message' => 'کاربر با موفقیت حذف شد.',
        ]);
    }

    private function save(Request $request, ?User $user = null): User
    {
        $rules = [
            'name' => ['required', 'string', 'max:255'],
            'username' => [
                'required', 'string', 'max:100', 'regex:/^[a-z_][a-z0-9_.-]*$/iD',
                Rule::notIn(['admin']),
                Rule::unique('users', 'username')->ignore($user?->id),
                Rule::unique('users', 'mobile')->ignore($user?->id),
            ],
            'mobile' => [
                'required', 'string', 'max:20', 'regex:/^\d+$/D',
                Rule::unique('users', 'mobile')->ignore($user?->id),
                Rule::unique('users', 'username')->ignore($user?->id),
            ],
            'password' => [$user ? 'nullable' : 'required', 'string', 'min:8', 'max:72'],
            'permissions' => ['present', 'array'],
            'permissions.*' => ['string', 'distinct', Rule::in(array_keys(Permission::OPTIONS))],
        ];

        if (is_string($request->input('username'))) {
            $request->merge(['username' => strtolower($request->input('username'))]);
        }

        $data = $request->validate($rules, [
            'username.regex' => 'نام کاربری را با حروف انگلیسی شروع کنید.',
            'username.not_in' => 'این نام کاربری برای مدیر اصلی رزرو شده است.',
            'username.unique' => 'این نام کاربری قبلاً ثبت شده است.',
            'mobile.regex' => 'شماره تماس کاربر باید فقط شامل ارقام انگلیسی باشد.',
            'mobile.unique' => 'این شماره تماس قبلاً ثبت شده است.',
            'password.min' => 'رمز عبور باید حداقل ۸ کاراکتر باشد.',
        ]);

        return DB::transaction(function () use ($user, $data) {
            $account = $user ? User::query()->lockForUpdate()->findOrFail($user->id) : new User();
            $account->fill([
                'name' => $data['name'],
                'username' => $data['username'],
                'mobile' => $data['mobile'],
            ]);

            if (isset($data['password'])) {
                $account->password = $data['password'];
                $account->has_password = true;
            }

            $account->save();

            $permissionName = "دسترسی‌های کاربر {$account->id}";
            $permission = $account->permission;

            if ($permission?->name !== $permissionName || $permission->users()->where('users.id', '!=', $account->id)->exists()) {
                $permission = new Permission(['name' => $permissionName]);
            }

            $permission->menus = array_values($data['permissions']);
            $permission->save();
            $account->permission()->associate($permission);
            $account->save();

            if ($user && isset($data['password'])) {
                $account->tokens()->delete();
            }

            return $account;
        });
    }

    private function userData(User $user): array
    {
        return [
            'id' => $user->id,
            'name' => $user->name,
            'username' => $user->username,
            'mobile' => $user->mobile,
            'permissions' => $user->permission?->menus ?? [],
        ];
    }
}

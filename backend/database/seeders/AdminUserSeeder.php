<?php

namespace Database\Seeders;

use App\Models\Permission;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class AdminUserSeeder extends Seeder
{
  public function run(): void
  {
    $permission = Permission::query()->where('name', 'Super Admin')->first();

    User::updateOrCreate(
      ['username' => 'admin'],
      [
        'name' => 'Admin',
        'username' => 'admin',
        'mobile' => '09123456789',
        'email' => 'admin@local.test',
        'password' => Hash::make('admin'),
        'has_password' => true,
        'is_admin' => true,
        'permission_id' => $permission?->id,
        'notifications_count' => 0,
        'inbox_count' => 0,
      ]
    );
  }
}

<?php

namespace Database\Seeders;

use App\Models\Permission;
use Illuminate\Database\Seeder;

class PermissionSeeder extends Seeder
{
  public function run(): void
  {
    Permission::updateOrCreate(
      ['name' => 'Super Admin'],
      [
        'menus' => [
          'dashboard',
          'customers',
          'services',
          'personnel',
          'service-requests',
          'sms',
          'settings',
        ],
      ]
    );
  }
}

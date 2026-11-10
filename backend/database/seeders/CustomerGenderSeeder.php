<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Schema;

class CustomerGenderSeeder extends Seeder
{
    public function run(): void
    {
        if (!Schema::hasColumn('customers', 'gender')) {
            return;
        }

        Model::withoutEvents(function (): void {
            \App\Models\Customer::query()
                ->whereNull('gender')
                ->update(['gender' => 'male']);
        });
    }
}

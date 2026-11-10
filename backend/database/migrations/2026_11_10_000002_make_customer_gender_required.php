<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasColumn('customers', 'gender')) {
            return;
        }

        DB::table('customers')->whereNull('gender')->update(['gender' => 'male']);

        if (DB::getDriverName() === 'mysql') {
            DB::statement("ALTER TABLE customers MODIFY gender ENUM('male', 'female') NOT NULL DEFAULT 'male'");
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('customers', 'gender') && DB::getDriverName() === 'mysql') {
            DB::statement("ALTER TABLE customers MODIFY gender ENUM('male', 'female') NULL DEFAULT 'male'");
        }
    }
};

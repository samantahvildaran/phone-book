<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasColumn('customers', 'gender')) {
            Schema::table('customers', function (Blueprint $table) {
                $table->enum('gender', ['male', 'female'])->default('male')->after('last_name');
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('customers', 'gender')) {
            Schema::table('customers', function (Blueprint $table) {
                $table->dropColumn('gender');
            });
        }
    }
};

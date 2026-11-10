<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasColumn('services', 'personnel_id')) {
            Schema::table('services', function (Blueprint $table) {
                $table->foreignId('personnel_id')
                    ->nullable()
                    ->after('description')
                    ->constrained('personnel')
                    ->nullOnDelete();
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('services', 'personnel_id')) {
            Schema::table('services', function (Blueprint $table) {
                $table->dropConstrainedForeignId('personnel_id');
            });
        }
    }
};

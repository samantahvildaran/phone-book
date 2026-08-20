<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('customers', function (Blueprint $table) {
            $table->string('national_code', 20)->nullable()->index()->after('acquaintance_type');
            $table->string('postal_code', 20)->nullable()->index()->after('national_code');
        });

        Schema::table('customer_cases', function (Blueprint $table) {
            $table->string('postal_code', 20)->nullable()->index()->after('national_code');
            $table->text('address')->nullable()->after('postal_code');
        });
    }

    public function down(): void
    {
        Schema::table('customer_cases', function (Blueprint $table) {
            $table->dropIndex(['postal_code']);
            $table->dropColumn(['postal_code', 'address']);
        });

        Schema::table('customers', function (Blueprint $table) {
            $table->dropIndex(['national_code']);
            $table->dropIndex(['postal_code']);
            $table->dropColumn(['national_code', 'postal_code']);
        });
    }
};

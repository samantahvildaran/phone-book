<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('sms_settings', function (Blueprint $table) {
            if (!Schema::hasColumn('sms_settings', 'source_address_mode')) {
                $table->string('source_address_mode', 20)->default('default')->after('api_password');
            }
        });
    }

    public function down(): void
    {
        Schema::table('sms_settings', function (Blueprint $table) {
            if (Schema::hasColumn('sms_settings', 'source_address_mode')) {
                $table->dropColumn('source_address_mode');
            }
        });
    }
};

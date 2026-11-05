<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        if (!Schema::hasColumn('sms_settings', 'sms_mode')) {
            Schema::table('sms_settings', function (Blueprint $table) {
                $table->string('sms_mode', 20)->default('pattern')->after('sms_enabled');
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('sms_settings', 'sms_mode')) {
            Schema::table('sms_settings', fn (Blueprint $table) => $table->dropColumn('sms_mode'));
        }
    }
};

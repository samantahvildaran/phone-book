<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasColumn('sms_settings', 'welcome_sms_template')) {
            Schema::table('sms_settings', function (Blueprint $table) {
                $table->text('welcome_sms_template')->nullable();
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('sms_settings', 'welcome_sms_template')) {
            Schema::table('sms_settings', function (Blueprint $table) {
                $table->dropColumn('welcome_sms_template');
            });
        }
    }
};

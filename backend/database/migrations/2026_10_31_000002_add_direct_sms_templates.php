<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('sms_settings', function (Blueprint $table) {
            if (!Schema::hasColumn('sms_settings', 'direct_welcome_sms_template')) {
                $table->text('direct_welcome_sms_template')->nullable();
            }
            if (!Schema::hasColumn('sms_settings', 'direct_after_call_sms_template')) {
                $table->text('direct_after_call_sms_template')->nullable();
            }
        });
    }

    public function down(): void
    {
        Schema::table('sms_settings', function (Blueprint $table) {
            $columns = [];
            foreach (['direct_welcome_sms_template', 'direct_after_call_sms_template'] as $column) {
                if (Schema::hasColumn('sms_settings', $column)) $columns[] = $column;
            }
            if ($columns) $table->dropColumn($columns);
        });
    }
};

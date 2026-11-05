<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('sms_settings', function (Blueprint $table) {
            $table->boolean('sms_enabled')->default(false);
            $table->string('api_username')->nullable();
            $table->text('api_password')->nullable();
            foreach (['welcome', 'after_call', 'manual', 'campaign'] as $kind) {
                $table->string($kind . '_pattern_code')->nullable();
                $table->string($kind . '_pattern_variables')->nullable();
            }
        });
        Schema::table('sms_logs', function (Blueprint $table) {
            $table->string('provider_error_code', 40)->nullable();
            $table->text('provider_error')->nullable();
            $table->string('event_key', 190)->nullable()->unique();
        });
    }
    public function down(): void
    {
        Schema::table('sms_logs', function (Blueprint $table) {
            $table->dropUnique(['event_key']);
            $table->dropColumn(['provider_error_code', 'provider_error', 'event_key']);
        });
        Schema::table('sms_settings', function (Blueprint $table) {
            $columns = ['sms_enabled', 'api_username', 'api_password'];
            foreach (['welcome', 'after_call', 'manual', 'campaign'] as $kind) {
                $columns[] = $kind . '_pattern_code';
                $columns[] = $kind . '_pattern_variables';
            }
            $table->dropColumn($columns);
        });
    }
};

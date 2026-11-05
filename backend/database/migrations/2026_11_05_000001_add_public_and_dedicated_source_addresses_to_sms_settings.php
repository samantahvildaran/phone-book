<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('sms_settings', function (Blueprint $table) {
            if (!Schema::hasColumn('sms_settings', 'public_source_address')) {
                $table->string('public_source_address', 30)->nullable()->after('source_address');
            }
            if (!Schema::hasColumn('sms_settings', 'dedicated_source_address')) {
                $table->string('dedicated_source_address', 30)->nullable()->after('public_source_address');
            }
        });

        if (Schema::hasColumn('sms_settings', 'source_address')) {
            DB::table('sms_settings')
                ->whereNull('public_source_address')
                ->whereNotNull('source_address')
                ->update(['public_source_address' => DB::raw('source_address')]);
        }

        DB::table('sms_settings')
            ->where('sms_mode', 'pattern')
            ->update(['sms_mode' => 'direct']);
    }

    public function down(): void
    {
        Schema::table('sms_settings', function (Blueprint $table) {
            $columns = [];
            if (Schema::hasColumn('sms_settings', 'dedicated_source_address')) $columns[] = 'dedicated_source_address';
            if (Schema::hasColumn('sms_settings', 'public_source_address')) $columns[] = 'public_source_address';
            if ($columns) $table->dropColumn($columns);
        });
    }
};

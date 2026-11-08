<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('service_requests', function (Blueprint $table) {
            $table->string('incoming_call_id', 100)->nullable();
            $table->unique(['customer_id', 'incoming_call_id', 'service_id'], 'service_requests_incoming_service_unique');
        });
    }

    public function down(): void
    {
        Schema::table('service_requests', function (Blueprint $table) {
            $table->dropUnique('service_requests_incoming_service_unique');
            $table->dropColumn('incoming_call_id');
        });
    }
};

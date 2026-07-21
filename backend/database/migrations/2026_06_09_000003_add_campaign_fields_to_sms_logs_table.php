<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
  public function up(): void
  {
    Schema::table('sms_logs', function (Blueprint $table) {
      $table->foreignId('campaign_id')
        ->nullable()
        ->after('customer_id')
        ->constrained('sms_campaigns')
        ->nullOnDelete();

      $table->enum('sms_type', ['manual', 'welcome', 'after_call', 'campaign'])
        ->default('manual')
        ->after('message')
        ->index();
    });
  }

  public function down(): void
  {
    Schema::table('sms_logs', function (Blueprint $table) {
      $table->dropConstrainedForeignId('campaign_id');
      $table->dropColumn('sms_type');
    });
  }
};
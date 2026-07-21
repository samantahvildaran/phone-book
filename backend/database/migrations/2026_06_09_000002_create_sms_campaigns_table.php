<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
  public function up(): void
  {
    Schema::create('sms_campaigns', function (Blueprint $table) {
      $table->id();

      $table->enum('target_group', [
        'gold',
        'silver',
        'bronze',
        'new_customers_this_month',
        'inactive_for_6_months',
      ])->index();

      $table->text('message');

      $table->enum('status', ['pending', 'sent', 'failed'])
        ->default('pending')
        ->index();

      $table->unsignedInteger('total_recipients')->default(0);
      $table->unsignedInteger('sent_count')->default(0);
      $table->unsignedInteger('failed_count')->default(0);

      $table->foreignId('sent_by')->nullable()
        ->constrained('users')
        ->nullOnDelete();

      $table->timestamp('sent_at')->nullable()->index();

      $table->timestamps();
    });
  }

  public function down(): void
  {
    Schema::dropIfExists('sms_campaigns');
  }
};
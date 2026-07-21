<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
  public function up(): void
  {
    Schema::create('sms_settings', function (Blueprint $table) {
      $table->id();

      $table->boolean('welcome_sms_enabled')->default(false);
      $table->boolean('after_call_sms_enabled')->default(false);

      $table->string('pattern_code')->nullable();

      $table->foreignId('updated_by')->nullable()
        ->constrained('users')
        ->nullOnDelete();

      $table->timestamps();
    });
  }

  public function down(): void
  {
    Schema::dropIfExists('sms_settings');
  }
};
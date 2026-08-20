<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
  public function up(): void
  {
    Schema::create('customer_cases', function (Blueprint $table) {
      $table->id();

      $table->foreignId('customer_id')
        ->constrained('customers')
        ->restrictOnDelete();

      $table->string('status', 20)->default('draft')->index();
      $table->string('case_number', 50)->nullable()->unique();
      $table->json('services_snapshot')->nullable();

      $table->date('case_date')->nullable();
      $table->string('admission_type', 100)->nullable();
      $table->date('mission_date')->nullable();
      $table->time('contact_time')->nullable();
      $table->time('action_time')->nullable();
      $table->string('subscription_code', 100)->nullable();
      $table->string('caller_name')->nullable();
      $table->string('mission_type', 100)->nullable();
      $table->string('shift', 100)->nullable();
      $table->string('admission_responsible')->nullable();

      $table->string('national_code', 20)->nullable()->index();
      $table->string('gender', 20)->nullable();
      $table->unsignedSmallInteger('age')->nullable();
      $table->text('medical_history')->nullable();

      $table->string('vehicle')->nullable();
      $table->decimal('start_km', 12, 1)->nullable();
      $table->decimal('end_km', 12, 1)->nullable();
      $table->string('driver_name')->nullable();
      $table->string('doctor_name')->nullable();
      $table->string('nurse_name')->nullable();

      $table->longText('mission_report')->nullable();
      $table->longText('equipment_materials')->nullable();

      $table->decimal('final_amount', 15, 2)->nullable();
      $table->decimal('remaining_amount', 15, 2)->nullable();
      $table->decimal('discount', 15, 2)->nullable();
      $table->decimal('received_amount', 15, 2)->nullable();
      $table->decimal('other_costs', 15, 2)->nullable();
      $table->string('receipt_type', 100)->nullable();
      $table->decimal('total_amount', 15, 2)->nullable();
      $table->string('payment_method', 30)->nullable();

      $table->time('mission_end_time')->nullable();
      $table->date('mission_end_date')->nullable();
      $table->text('doctor_recommendations')->nullable();
      $table->string('receiver_after_mission')->nullable();

      $table->foreignId('created_by')->nullable()
        ->constrained('users')
        ->nullOnDelete();

      $table->foreignId('finalized_by')->nullable()
        ->constrained('users')
        ->nullOnDelete();

      $table->timestamp('finalized_at')->nullable();
      $table->timestamps();

      $table->index(['customer_id', 'status']);
      $table->index(['customer_id', 'mission_date']);
      $table->index(['customer_id', 'id']);
    });

    Schema::create('customer_case_service', function (Blueprint $table) {
      $table->id();
      $table->foreignId('customer_case_id')
        ->constrained('customer_cases')
        ->cascadeOnDelete();
      $table->foreignId('service_id')
        ->constrained('services')
        ->cascadeOnDelete();
      $table->timestamps();

      $table->unique(['customer_case_id', 'service_id']);
    });
  }

  public function down(): void
  {
    Schema::dropIfExists('customer_case_service');
    Schema::dropIfExists('customer_cases');
  }
};
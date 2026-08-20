<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
  public function up(): void
  {
    Schema::create('customer_service', function (Blueprint $table) {
      $table->id();
      $table->foreignId('customer_id')->constrained('customers')->cascadeOnDelete();
      $table->foreignId('service_id')->constrained('services')->cascadeOnDelete();
      $table->timestamps();

      $table->unique(['customer_id', 'service_id']);
    });

    // Preserve existing single-service data during the transition.
    if (Schema::hasColumn('customers', 'service_id')) {
      $now = now();

      DB::table('customers')
        ->whereNotNull('service_id')
        ->select(['id', 'service_id'])
        ->orderBy('id')
        ->chunkById(500, function ($customers) use ($now) {
          $rows = [];

          foreach ($customers as $customer) {
            $rows[] = [
              'customer_id' => $customer->id,
              'service_id' => $customer->service_id,
              'created_at' => $now,
              'updated_at' => $now,
            ];
          }

          if ($rows !== []) {
            DB::table('customer_service')->insertOrIgnore($rows);
          }
        });
    }
  }

  public function down(): void
  {
    Schema::dropIfExists('customer_service');
  }
};
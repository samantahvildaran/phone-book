<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('customers', function (Blueprint $table) {
            $table->id();

            $table->string('first_name');
            $table->string('last_name')->nullable();

            $table->string('mobile', 20)->unique();
            $table->string('phone', 20)->nullable()->index();

            $table->string('acquaintance_type')->nullable();
            $table->text('address')->nullable();

            $table->date('birth_date')->nullable();
            $table->date('first_purchase_date')->nullable();
            $table->string('email')->nullable();
            $table->string('company')->nullable();
            $table->enum('customer_type', ['gold', 'silver', 'bronze', 'blacklist'])
                ->default('bronze')
                ->index();

            $table->text('description')->nullable();

            $table->foreignId('created_by')->nullable()
                ->constrained('users')
                ->nullOnDelete();

            $table->timestamps();

            $table->index(['first_name', 'last_name']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('customers');
    }
};
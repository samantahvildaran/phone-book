<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
return new class extends Migration {
  public function up(): void { Schema::table('sms_settings', function (Blueprint $t) { $t->string('api_base_url')->nullable(); $t->text('api_token')->nullable(); $t->string('source_address')->nullable(); $t->unsignedSmallInteger('api_timeout')->default(15); }); }
  public function down(): void { Schema::table('sms_settings', function (Blueprint $t) { $t->dropColumn(['api_base_url','api_token','source_address','api_timeout']); }); }
};

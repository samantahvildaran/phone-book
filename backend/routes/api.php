<?php

use App\Http\Controllers\Api\CustomerController;
use App\Http\Controllers\Api\CustomerCaseController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\ServiceController;
use App\Http\Controllers\Api\ServiceRequestController;
use App\Http\Controllers\Api\SmsController;
use App\Http\Controllers\Api\VoipController;
use App\Http\Controllers\AuthController;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\CallHistoryController;

Route::prefix('auth')->group(function () {
  Route::post('/login', [AuthController::class, 'login']);

  Route::middleware('auth:sanctum')->group(function () {
    Route::get('/profile', [AuthController::class, 'profile']);
    Route::post('/logout', [AuthController::class, 'logout']);
  });
});

Route::middleware('auth:sanctum')->group(function () {
  Route::get('/dashboard/stats', [DashboardController::class, 'stats']);
  Route::prefix('calls')->group(function () {
    Route::get('/history', [CallHistoryController::class, 'index']);
    Route::get('/stats', [CallHistoryController::class, 'stats']);
  });
  Route::prefix('customers')->group(function () {
    Route::get('/', [CustomerController::class, 'index']);
    Route::post('/', [CustomerController::class, 'store']);
    Route::post('/quick-store', [CustomerController::class, 'quickStore']);
    Route::get('/{customer}', [CustomerController::class, 'show']);
    Route::put('/{customer}', [CustomerController::class, 'update']);
    Route::delete('/{customer}', [CustomerController::class, 'destroy']);
  });

  Route::post('/cases/{customerCase}/finalize', [CustomerCaseController::class, 'finalize']);
  Route::apiResource('cases', CustomerCaseController::class)
    ->parameters(['cases' => 'customerCase']);

  Route::apiResource('services', ServiceController::class);
  Route::apiResource('service-requests', ServiceRequestController::class);

  Route::prefix('voip')->group(function () {
    Route::get('/incoming', [VoipController::class, 'incoming']);
    Route::get('/lookup', [VoipController::class, 'lookup']);
    Route::post('/call', [VoipController::class, 'call']);
  });

  Route::prefix('sms')->group(function () {
      Route::get('/logs', [SmsController::class, 'logs']);
      Route::post('/send', [SmsController::class, 'send']);

      Route::get('/settings', [SmsController::class, 'settings']);
      Route::put('/settings', [SmsController::class, 'updateSettings']);

      Route::post('/bulk-send', [SmsController::class, 'bulkSend']);
      Route::get('/campaigns', [SmsController::class, 'campaigns']);
      Route::post('/test-connection', [SmsController::class, 'testConnection']);
  });
});
<?php

use App\Http\Controllers\Api\CustomerController;
use App\Http\Controllers\Api\CustomerCaseController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\ServiceController;
use App\Http\Controllers\Api\ServiceRequestController;
use App\Http\Controllers\Api\SmsController;
use App\Http\Controllers\Api\UserController;
use App\Http\Controllers\Api\VoipController;
use App\Http\Controllers\Api\PersonnelController;
use App\Http\Controllers\AuthController;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\CallHistoryController;

Route::prefix('auth')->group(function () {
  Route::post('/login', [AuthController::class, 'login']);

  Route::middleware('auth:sanctum')->group(function () {
    Route::get('/profile', [AuthController::class, 'profile']);
    Route::put('/profile/password', [AuthController::class, 'changePassword']);
    Route::post('/logout', [AuthController::class, 'logout']);
  });
});

Route::get('/public/customers', [CustomerController::class, 'publicIndex']);
Route::get('/public/customers/lookup', [CustomerController::class, 'publicLookup']);

Route::middleware('auth:sanctum')->group(function () {
  Route::apiResource('users', UserController::class)
    ->only(['index', 'store', 'update', 'destroy'])
    ->middleware('can:manage-users');

  Route::get('/dashboard/stats', [DashboardController::class, 'stats'])->middleware('can:dashboard');
  Route::prefix('calls')->middleware('can:dashboard')->group(function () {
    Route::get('/history', [CallHistoryController::class, 'index']);
    Route::get('/stats', [CallHistoryController::class, 'stats']);
  });
  Route::prefix('customers')->middleware('can:customers')->group(function () {
    Route::get('/', [CustomerController::class, 'index']);
    Route::post('/', [CustomerController::class, 'store']);
    Route::post('/quick-store', [CustomerController::class, 'quickStore']);
    Route::post('/{customer}/call-services', [CustomerController::class, 'storeCallServices']);
    Route::get('/{customer}', [CustomerController::class, 'show']);
    Route::put('/{customer}', [CustomerController::class, 'update']);
    Route::delete('/{customer}', [CustomerController::class, 'destroy']);
  });

  Route::post('/cases/{customerCase}/finalize', [CustomerCaseController::class, 'finalize'])
    ->middleware('can:customers');
  Route::apiResource('cases', CustomerCaseController::class)
    ->parameters(['cases' => 'customerCase'])
    ->middleware('can:customers');

  Route::get('/services', [ServiceController::class, 'index'])->middleware('can:service-catalog');
  Route::apiResource('services', ServiceController::class)->except('index')->middleware('can:services');
  Route::apiResource('personnel', PersonnelController::class)->middleware('can:personnel');
  Route::apiResource('service-requests', ServiceRequestController::class)->middleware('can:service-requests');

  Route::prefix('voip')->group(function () {
    Route::get('/incoming', [VoipController::class, 'incoming']);
    Route::get('/lookup', [VoipController::class, 'lookup']);
    Route::post('/call', [VoipController::class, 'call']);
  });

  Route::post('/sms/send', [SmsController::class, 'send'])->middleware('can:sms');
  Route::prefix('sms')->middleware('can:settings')->group(function () {
    Route::get('/logs', [SmsController::class, 'logs']);
    Route::get('/settings', [SmsController::class, 'settings']);
    Route::put('/settings', [SmsController::class, 'updateSettings']);
    Route::post('/bulk-send', [SmsController::class, 'bulkSend']);
    Route::get('/campaigns', [SmsController::class, 'campaigns']);
    Route::post('/test-connection', [SmsController::class, 'testConnection']);
  });
});

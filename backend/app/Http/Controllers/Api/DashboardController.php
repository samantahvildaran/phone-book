<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Customer;
use App\Models\ServiceRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Carbon;

class DashboardController extends Controller
{
  public function stats(): JsonResponse
  {
    $failedStatuses = [
      'failed',
      'busy',
      'no-answer',
      'no answer',
      'cancel',
      'cancelled',
      'canceled',
      'unanswered',
      'not_answered',
      'not answered',
    ];

    $totalCalls = ServiceRequest::query()->count();

    $failedCalls = ServiceRequest::query()
      ->whereNotNull('status')
      ->where(function ($query) use ($failedStatuses) {
        foreach ($failedStatuses as $status) {
          $query->orWhereRaw('LOWER(status) = ?', [mb_strtolower($status)]);
        }
      })
      ->count();

    $todayNewCustomers = Customer::query()
      ->whereDate('created_at', today())
      ->count();

    $todayServices = ServiceRequest::query()
      ->whereDate('requested_at', today())
      ->count();

    $chart = collect(range(6, 0))
      ->map(function ($daysAgo) use ($failedStatuses) {
        $date = Carbon::today()->subDays($daysAgo);

        $total = ServiceRequest::query()
          ->whereDate('requested_at', $date->toDateString())
          ->count();

        $failed = ServiceRequest::query()
          ->whereDate('requested_at', $date->toDateString())
          ->whereNotNull('status')
          ->where(function ($query) use ($failedStatuses) {
            foreach ($failedStatuses as $status) {
              $query->orWhereRaw('LOWER(status) = ?', [mb_strtolower($status)]);
            }
          })
          ->count();

        return [
          'label' => $this->getPersianDayLabel($date),
          'date' => $date->toDateString(),
          'total_calls' => $total,
          'failed_calls' => $failed,
        ];
      })
      ->values();

    return response()->json([
      'success' => true,
      'message' => 'آمار داشبورد با موفقیت دریافت شد.',
      'data' => [
        'total_calls' => $totalCalls,
        'failed_calls' => $failedCalls,
        'today_new_customers' => $todayNewCustomers,
        'today_services' => $todayServices,
        'chart' => $chart,
      ],
    ]);
  }

  private function getPersianDayLabel(Carbon $date): string
  {
    return match ((int) $date->dayOfWeek) {
      Carbon::SATURDAY => 'شنبه',
      Carbon::SUNDAY => 'یکشنبه',
      Carbon::MONDAY => 'دوشنبه',
      Carbon::TUESDAY => 'سه‌شنبه',
      Carbon::WEDNESDAY => 'چهارشنبه',
      Carbon::THURSDAY => 'پنجشنبه',
      Carbon::FRIDAY => 'جمعه',
      default => $date->format('Y-m-d'),
    };
  }
}
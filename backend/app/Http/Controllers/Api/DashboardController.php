<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CdrRecord;
use App\Models\Customer;
use App\Models\ServiceRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Carbon;

class DashboardController extends Controller
{
  public function stats(): JsonResponse
  {
    $today = Carbon::today();
    $weekStart = Carbon::today()->startOfWeek();

    // ─── آمار تماس‌ها از CDR Issabel ───
    $todayCalls = CdrRecord::query()
      ->whereDate('calldate', $today->toDateString())
      ->count();

    $todayAnswered = CdrRecord::query()
      ->whereDate('calldate', $today->toDateString())
      ->where('disposition', 'ANSWERED')
      ->count();

    $todayMissed = CdrRecord::query()
      ->whereDate('calldate', $today->toDateString())
      ->whereIn('disposition', ['NO ANSWER', 'BUSY', 'FAILED'])
      ->count();

    $todayInbound = CdrRecord::query()
      ->whereDate('calldate', $today->toDateString())
      ->inbound()
      ->count();

    $todayOutbound = CdrRecord::query()
      ->whereDate('calldate', $today->toDateString())
      ->outbound()
      ->count();

    // ─── آمار مشتریان ───
    $totalCustomers = Customer::query()->count();
    $todayNewCustomers = Customer::query()
      ->whereDate('created_at', $today)
      ->count();

    // ─── آمار درخواست‌های خدمت ───
    $todayServices = ServiceRequest::query()
      ->whereDate('requested_at', $today)
      ->count();

    $pendingServices = ServiceRequest::query()
      ->where('status', 'pending')
      ->count();

    // ─── نمودار ۷ روز اخیر ───
    $chart = collect(range(6, 0))->map(function ($daysAgo) {
      $date = Carbon::today()->subDays($daysAgo);
      $dateStr = $date->toDateString();

      $total = CdrRecord::query()
        ->whereDate('calldate', $dateStr)
        ->count();

      $answered = CdrRecord::query()
        ->whereDate('calldate', $dateStr)
        ->where('disposition', 'ANSWERED')
        ->count();

      $missed = CdrRecord::query()
        ->whereDate('calldate', $dateStr)
        ->whereIn('disposition', ['NO ANSWER', 'BUSY', 'FAILED'])
        ->count();

      $inbound = CdrRecord::query()
        ->whereDate('calldate', $dateStr)
        ->inbound()
        ->count();

      $outbound = CdrRecord::query()
        ->whereDate('calldate', $dateStr)
        ->outbound()
        ->count();

      return [
        'label' => $this->getPersianDayLabel($date),
        'date' => $dateStr,
        'total_calls' => $total,
        'answered_calls' => $answered,
        'failed_calls' => $missed,
        'inbound_calls' => $inbound,
        'outbound_calls' => $outbound,
      ];
    })->values();

    // ─── آخرین تماس‌ها ───
    $recentCalls = CdrRecord::query()
      ->whereNotNull('uniqueid')
      ->where('uniqueid', '!=', '')
      ->latest('calldate')
      ->limit(10)
      ->get()
      ->map(function ($record) {
        $number = $record->normalized_number;
        $customer = $this->findCustomerByNumber($number);

        return [
          'id' => $record->uniqueid,
          'calldate' => $record->calldate->toISOString(),
          'type' => $record->call_type,
          'number' => $number,
          'extension' => $record->extension,
          'duration' => $record->duration,
          'billsec' => $record->billsec,
          'disposition' => $record->disposition,
          'disposition_fa' => $record->disposition_fa,
          'customer_name' => $customer?->full_name,
        ];
      });

    return response()->json([
      'success' => true,
      'message' => 'آمار داشبورد با موفقیت دریافت شد.',
      'data' => [
        'today_calls' => $todayCalls,
        'today_answered' => $todayAnswered,
        'today_missed' => $todayMissed,
        'today_inbound' => $todayInbound,
        'today_outbound' => $todayOutbound,
        'total_customers' => $totalCustomers,
        'today_new_customers' => $todayNewCustomers,
        'today_services' => $todayServices,
        'pending_services' => $pendingServices,
        'chart' => $chart,
        'recent_calls' => $recentCalls,
      ],
    ]);
  }

  private function findCustomerByNumber(string $number): ?Customer
  {
    if ($number === '' || preg_match('/^\d{1,4}$/', $number)) {
      return null;
    }

    $variants = array_values(array_unique(array_filter([
      $number,
      str_starts_with($number, '0') ? '98' . substr($number, 1) : null,
      str_starts_with($number, '0') ? '+98' . substr($number, 1) : null,
    ])));

    return Customer::query()
      ->where(function ($query) use ($variants) {
        foreach ($variants as $variant) {
          $query->orWhere('mobile', $variant)->orWhere('phone', $variant);
        }
      })
      ->first();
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

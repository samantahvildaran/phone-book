<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CdrRecord;
use App\Models\Customer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;

class CallHistoryController extends Controller
{
  /**
   * لیست تاریخچه تماس‌ها با فیلتر دوره
   */
  public function index(Request $request): JsonResponse
  {
    $search = trim((string) $request->query('search', ''));
    $type = $request->query('type'); // inbound, outbound
    $period = $request->query('period'); // today, yesterday, week, month
    $dateFrom = $request->query('date_from');
    $dateTo = $request->query('date_to');
    $disposition = $request->query('disposition');
    $limit = (int) $request->query('limit', 30);
    $limit = $limit > 0 ? min($limit, 100) : 30;

    $query = CdrRecord::query()
      ->whereNotNull('uniqueid')
      ->where('uniqueid', '!=', '')
      ->latest('calldate');

    // فیلتر دوره زمانی
    if ($period) {
      switch ($period) {
        case 'today':
          $query->whereDate('calldate', Carbon::today()->toDateString());
          break;
        case 'yesterday':
          $query->whereDate('calldate', Carbon::yesterday()->toDateString());
          break;
        case 'week':
          $query->where('calldate', '>=', Carbon::today()->startOfWeek()->toDateString())
            ->where('calldate', '<=', Carbon::today()->endOfWeek()->toDateString());
          break;
        case 'month':
          $query->where('calldate', '>=', Carbon::today()->startOfMonth()->toDateString())
            ->where('calldate', '<=', Carbon::today()->endOfMonth()->toDateString());
          break;
      }
    }

    // فیلتر نوع تماس
    if ($type === 'inbound') {
      $query->inbound();
    } elseif ($type === 'outbound') {
      $query->outbound();
    }

    // فیلتر تاریخ
    if ($dateFrom) {
      $query->whereDate('calldate', '>=', $dateFrom);
    }
    if ($dateTo) {
      $query->whereDate('calldate', '<=', $dateTo);
    }

    // فیلتر وضعیت
    if ($disposition) {
      $query->where('disposition', strtoupper($disposition));
    }

    // جستجو
    if ($search !== '') {
      $query->where(function ($q) use ($search) {
        $q->where('src', 'like', "%{$search}%")
          ->orWhere('dst', 'like', "%{$search}%")
          ->orWhere('cnam', 'like', "%{$search}%")
          ->orWhere('clid', 'like', "%{$search}%");
      });
    }

    $records = $query->paginate($limit);

    // enrich با اطلاعات مشتری
    $enriched = collect($records->items())->map(function ($record) {
      $number = $record->normalized_number;
      $customer = $this->findCustomerByNumber($number);

      return [
        'id' => $record->uniqueid,
        'calldate' => $record->calldate->toISOString(),
        'type' => $record->call_type,
        'number' => $record->normalized_number,
        'extension' => $record->extension,
        'duration' => $record->duration,
        'billsec' => $record->billsec,
        'disposition' => $record->disposition,
        'disposition_fa' => $record->disposition_fa,
        'channel' => $record->channel,
        'dstchannel' => $record->dstchannel,
        'customer' => $customer ? [
          'id' => $customer->id,
          'full_name' => $customer->full_name,
          'mobile' => $customer->mobile,
          'customer_type' => $customer->customer_type,
        ] : null,
      ];
    });

    // محاسبه آمار این دوره
    $statsQuery = CdrRecord::query();
    if ($period) {
      switch ($period) {
        case 'today':
          $statsQuery->whereDate('calldate', Carbon::today()->toDateString());
          break;
        case 'yesterday':
          $statsQuery->whereDate('calldate', Carbon::yesterday()->toDateString());
          break;
        case 'week':
          $statsQuery->where('calldate', '>=', Carbon::today()->startOfWeek()->toDateString())
            ->where('calldate', '<=', Carbon::today()->endOfWeek()->toDateString());
          break;
        case 'month':
          $statsQuery->where('calldate', '>=', Carbon::today()->startOfMonth()->toDateString())
            ->where('calldate', '<=', Carbon::today()->endOfMonth()->toDateString());
          break;
      }
    }

    $stats = [
      'total' => (clone $statsQuery)->count(),
      'answered' => (clone $statsQuery)->where('disposition', 'ANSWERED')->count(),
      'missed' => (clone $statsQuery)->whereIn('disposition', ['NO ANSWER', 'BUSY', 'FAILED'])->count(),
      'inbound' => (clone $statsQuery)->inbound()->count(),
      'outbound' => (clone $statsQuery)->outbound()->count(),
    ];

    return response()->json([
      'success' => true,
      'message' => 'تاریخچه تماس‌ها با موفقیت دریافت شد.',
      'data' => $enriched,
      'stats' => $stats,
      'meta' => [
        'currentPage' => $records->currentPage(),
        'lastPage' => $records->lastPage(),
        'perPage' => $records->perPage(),
        'total' => $records->total(),
      ],
    ]);
  }

  /**
   * آمار تماس‌ها برای داشبورد
   */
  public function stats(Request $request): JsonResponse
  {
    $days = (int) $request->query('days', 7);
    $startDate = Carbon::today()->subDays($days - 1);

    $totalCalls = CdrRecord::query()
      ->where('calldate', '>=', $startDate)
      ->count();

    $answeredCalls = CdrRecord::query()
      ->where('calldate', '>=', $startDate)
      ->where('disposition', 'ANSWERED')
      ->count();

    $missedCalls = CdrRecord::query()
      ->where('calldate', '>=', $startDate)
      ->whereIn('disposition', ['NO ANSWER', 'BUSY', 'FAILED'])
      ->count();

    $inboundCalls = CdrRecord::query()
      ->where('calldate', '>=', $startDate)
      ->inbound()
      ->count();

    $outboundCalls = CdrRecord::query()
      ->where('calldate', '>=', $startDate)
      ->outbound()
      ->count();

    $chart = collect(range($days - 1, 0))->map(function ($daysAgo) {
      $date = Carbon::today()->subDays($daysAgo);

      return [
        'label' => $this->getPersianDayLabel($date),
        'date' => $date->toDateString(),
        'total' => CdrRecord::query()->whereDate('calldate', $date->toDateString())->count(),
        'answered' => CdrRecord::query()->whereDate('calldate', $date->toDateString())->where('disposition', 'ANSWERED')->count(),
        'missed' => CdrRecord::query()->whereDate('calldate', $date->toDateString())->whereIn('disposition', ['NO ANSWER', 'BUSY', 'FAILED'])->count(),
        'inbound' => CdrRecord::query()->whereDate('calldate', $date->toDateString())->inbound()->count(),
        'outbound' => CdrRecord::query()->whereDate('calldate', $date->toDateString())->outbound()->count(),
      ];
    })->values();

    return response()->json([
      'success' => true,
      'message' => 'آمار تماس‌ها با موفقیت دریافت شد.',
      'data' => [
        'total_calls' => $totalCalls,
        'answered_calls' => $answeredCalls,
        'missed_calls' => $missedCalls,
        'inbound_calls' => $inboundCalls,
        'outbound_calls' => $outboundCalls,
        'answer_rate' => $totalCalls > 0 ? round(($answeredCalls / $totalCalls) * 100, 1) : 0,
        'chart' => $chart,
      ],
    ]);
  }

  private function findCustomerByNumber(string $number): ?Customer
  {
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

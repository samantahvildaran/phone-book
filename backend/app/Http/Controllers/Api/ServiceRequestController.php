<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreServiceRequestItemRequest;
use App\Http\Requests\UpdateServiceRequestItemRequest;
use App\Http\Resources\ServiceRequestCollection;
use App\Http\Resources\ServiceRequestResource;
use App\Models\ServiceRequest;
use App\Support\CatalogSearch;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ServiceRequestController extends Controller
{
  public function index(Request $request): ServiceRequestCollection
  {
    $search = trim((string) $request->input('search', ''));
    $period = trim((string) $request->input('period', ''));
    $limit = (int) $request->input('limit', $request->input('per_page', 50));

    $limit = $limit > 0 ? min($limit, 100) : 50;

    $query = ServiceRequest::query()
      ->with(['customer', 'service', 'creator'])
      ->latest('requested_at')
      ->latest('id');

    if ($period === 'today') {
      $query->whereDate('requested_at', now()->toDateString());
    }

    if ($period === 'week') {
      $query->whereBetween('requested_at', [
        now()->startOfWeek()->toDateTimeString(),
        now()->endOfWeek()->toDateTimeString(),
      ]);
    }

    if ($period === 'month') {
      $query->whereBetween('requested_at', [
        now()->startOfMonth()->toDateTimeString(),
        now()->endOfMonth()->toDateTimeString(),
      ]);
    }

    if ($search !== '') {
      $search = CatalogSearch::normalize($search);
      $pattern = CatalogSearch::pattern($search);
      $query->where(function ($q) use ($search, $pattern) {
        $q->whereRaw(CatalogSearch::column('caller_number') . " LIKE ? ESCAPE '!'", [$pattern])
          ->orWhereRaw(CatalogSearch::column('status') . " LIKE ? ESCAPE '!'", [$pattern])
          ->orWhereRaw(CatalogSearch::column('description') . " LIKE ? ESCAPE '!'", [$pattern])
          ->orWhereHas('customer', function ($customerQuery) use ($search, $pattern) {
            $customerQuery->where(function ($names) use ($search) {
              foreach (preg_split('/\s+/u', $search, -1, PREG_SPLIT_NO_EMPTY) as $term) {
                $names->where(function ($part) use ($term) {
                  $part->whereRaw(CatalogSearch::column('first_name') . " LIKE ? ESCAPE '!'", [CatalogSearch::pattern($term)])
                    ->orWhereRaw(CatalogSearch::column('last_name') . " LIKE ? ESCAPE '!'", [CatalogSearch::pattern($term)]);
                });
              }
            });
            foreach (['mobile', 'phone', 'company'] as $column) {
              $customerQuery->orWhereRaw(CatalogSearch::column($column) . " LIKE ? ESCAPE '!'", [$pattern]);
            }
          })
          ->orWhereHas('service', function ($serviceQuery) use ($pattern) {
            $serviceQuery->whereRaw(CatalogSearch::column('name') . " LIKE ? ESCAPE '!'", [$pattern])
              ->orWhereRaw(CatalogSearch::column('description') . " LIKE ? ESCAPE '!'", [$pattern]);
          });
      });
    }

    $items = $query->paginate($limit);

    return new ServiceRequestCollection($items);
  }

  public function store(StoreServiceRequestItemRequest $request): JsonResponse
  {
    $item = ServiceRequest::create([
      'customer_id' => $request->integer('customer_id'),
      'service_id' => $request->integer('service_id'),
      'caller_number' => $request->input('caller_number'),
      'requested_at' => $request->input('requested_at'),
      'status' => $request->input('status', 'pending'),
      'description' => $request->input('description'),
      'created_by' => auth()->id(),
    ]);

    $item->load(['customer', 'service', 'creator']);

    return response()->json([
      'success' => true,
      'message' => 'درخواست خدمت با موفقیت ثبت شد.',
      'data' => new ServiceRequestResource($item),
    ], 201);
  }

  public function show(ServiceRequest $serviceRequest): JsonResponse
  {
    $serviceRequest->load(['customer', 'service', 'creator']);

    return response()->json([
      'success' => true,
      'message' => 'اطلاعات درخواست خدمت با موفقیت دریافت شد.',
      'data' => new ServiceRequestResource($serviceRequest),
    ]);
  }

  public function update(
    UpdateServiceRequestItemRequest $request,
    ServiceRequest $serviceRequest
  ): JsonResponse {
    $serviceRequest->update([
      'customer_id' => $request->integer('customer_id'),
      'service_id' => $request->integer('service_id'),
      'caller_number' => $request->input('caller_number'),
      'requested_at' => $request->input('requested_at'),
      'status' => $request->input('status', 'pending'),
      'description' => $request->input('description'),
    ]);

    $serviceRequest->load(['customer', 'service', 'creator']);

    return response()->json([
      'success' => true,
      'message' => 'درخواست خدمت با موفقیت ویرایش شد.',
      'data' => new ServiceRequestResource($serviceRequest),
    ]);
  }

  public function destroy(ServiceRequest $serviceRequest): JsonResponse
  {
    $serviceRequest->delete();

    return response()->json([
      'success' => true,
      'message' => 'درخواست خدمت با موفقیت حذف شد.',
    ]);
  }
}
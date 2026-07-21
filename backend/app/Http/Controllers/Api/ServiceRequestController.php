<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreServiceRequestItemRequest;
use App\Http\Requests\UpdateServiceRequestItemRequest;
use App\Http\Resources\ServiceRequestCollection;
use App\Http\Resources\ServiceRequestResource;
use App\Models\ServiceRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ServiceRequestController extends Controller
{
  public function index(Request $request): ServiceRequestCollection
  {
    $search = trim((string) $request->input('search', ''));
    $period = trim((string) $request->input('period', ''));
    $limit = (int) $request->input('limit', 30);

    $limit = $limit > 0 ? min($limit, 100) : 30;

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
      $query->where(function ($q) use ($search) {
        $q->where('caller_number', 'like', "%{$search}%")
          ->orWhere('status', 'like', "%{$search}%")
          ->orWhere('description', 'like', "%{$search}%")
          ->orWhereHas('customer', function ($customerQuery) use ($search) {
            $customerQuery
              ->where('first_name', 'like', "%{$search}%")
              ->orWhere('last_name', 'like', "%{$search}%")
              ->orWhere('mobile', 'like', "%{$search}%")
              ->orWhere('phone', 'like', "%{$search}%")
              ->orWhere('company', 'like', "%{$search}%");
          })
          ->orWhereHas('service', function ($serviceQuery) use ($search) {
            $serviceQuery
              ->where('name', 'like', "%{$search}%")
              ->orWhere('description', 'like', "%{$search}%");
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
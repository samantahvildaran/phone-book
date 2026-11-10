<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreServiceRequest;
use App\Http\Requests\UpdateServiceRequest;
use App\Http\Resources\ServiceResource;
use App\Models\Service;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ServiceController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $search = trim((string) $request->query('search', ''));
        $limit = (int) $request->query('limit', 30);

        $limit = $limit > 0 ? min($limit, 100) : 30;

        $query = Service::query()
            ->with(['creator:id,name,username', 'personnel:id,full_name,phone,position'])
            ->latest('id');

        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('description', 'like', "%{$search}%");
            });
        }

        $services = $query->paginate($limit);

        return response()->json([
            'success' => true,
            'message' => 'لیست خدمات با موفقیت دریافت شد.',
            'data' => ServiceResource::collection($services->items()),
            'meta' => [
                'currentPage' => $services->currentPage(),
                'lastPage' => $services->lastPage(),
                'perPage' => $services->perPage(),
                'total' => $services->total(),
            ],
        ]);
    }

    public function store(StoreServiceRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $service = Service::create([
            'name' => $validated['name'],
            'description' => $validated['description'] ?? null,
            'personnel_id' => $validated['personnel_id'] ?? null,
            'is_active' => $validated['is_active'] ?? true,
            'created_by' => $request->user()?->id,
        ]);

        $service->load(['creator:id,name,username', 'personnel:id,full_name,phone,position']);

        return response()->json([
            'success' => true,
            'message' => 'خدمت با موفقیت ثبت شد.',
            'data' => new ServiceResource($service),
        ], 201);
    }

    public function show(Service $service): JsonResponse
    {
        $service->load(['creator:id,name,username', 'personnel:id,full_name,phone,position']);

        return response()->json([
            'success' => true,
            'message' => 'اطلاعات خدمت دریافت شد.',
            'data' => new ServiceResource($service),
        ]);
    }

    public function update(UpdateServiceRequest $request, Service $service): JsonResponse
    {
        $validated = $request->validated();

        $service->update([
            'name' => $validated['name'],
            'description' => $validated['description'] ?? null,
            'personnel_id' => $validated['personnel_id'] ?? null,
            'is_active' => $validated['is_active'] ?? true,
        ]);

        $service->load(['creator:id,name,username', 'personnel:id,full_name,phone,position']);

        return response()->json([
            'success' => true,
            'message' => 'خدمت با موفقیت بروزرسانی شد.',
            'data' => new ServiceResource($service),
        ]);
    }

    public function destroy(Service $service): JsonResponse
    {
        $service->delete();

        return response()->json([
            'success' => true,
            'message' => 'خدمت با موفقیت حذف شد.',
        ]);
    }
}

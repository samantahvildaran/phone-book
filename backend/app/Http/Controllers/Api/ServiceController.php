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
        $limit = (int) $request->query('limit', $request->query('per_page', 50));

        $limit = $limit > 0 ? min($limit, 100) : 50;

        $query = Service::query()
            ->with(['creator:id,name,username', 'personnel:id,full_name,phone,position'])
            ->latest('id');

        if ($request->has('ids')) {
            $ids = array_slice(array_values(array_filter(explode(',', (string) $request->query('ids')), static fn ($id) => ctype_digit($id) && (int) $id > 0)), 0, 100);
            $query->whereIn('id', $ids);
        }

        if ($request->boolean('active_only')) {
            $query->where('is_active', true);
        }

        if ($search !== '') {
            $search = \App\Support\CatalogSearch::normalize($search);
            $query->where(function ($q) use ($search) {
                $q->whereRaw(\App\Support\CatalogSearch::column('name') . " LIKE ? ESCAPE '!'", [\App\Support\CatalogSearch::pattern($search)]);
                $q->orWhereRaw(\App\Support\CatalogSearch::column('description') . " LIKE ? ESCAPE '!'", [\App\Support\CatalogSearch::pattern($search)]);
                $q->orWhereHas('personnel', function ($personnel) use ($search) {
                    $personnel->whereRaw(\App\Support\CatalogSearch::column('full_name') . " LIKE ? ESCAPE '!'", [\App\Support\CatalogSearch::pattern($search)])
                        ->orWhereRaw(\App\Support\CatalogSearch::column('phone') . " LIKE ? ESCAPE '!'", [\App\Support\CatalogSearch::pattern($search)]);
                });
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

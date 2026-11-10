<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StorePersonnelRequest;
use App\Http\Requests\UpdatePersonnelRequest;
use App\Http\Resources\PersonnelResource;
use App\Models\Personnel;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PersonnelController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $search = trim((string) $request->query('search', ''));
        $limit = (int) $request->query('limit', 30);
        $limit = $limit > 0 ? min($limit, 100) : 30;

        $query = Personnel::query()->latest('id');

        if ($search !== '') {
            $query->where(function ($builder) use ($search) {
                $builder
                    ->where('full_name', 'like', "%{$search}%")
                    ->orWhere('phone', 'like', "%{$search}%")
                    ->orWhere('position', 'like', "%{$search}%");
            });
        }

        $items = $query->paginate($limit);

        return response()->json([
            'success' => true,
            'message' => 'لیست پرسنل با موفقیت دریافت شد.',
            'data' => PersonnelResource::collection($items->items()),
            'meta' => [
                'currentPage' => $items->currentPage(),
                'lastPage' => $items->lastPage(),
                'perPage' => $items->perPage(),
                'total' => $items->total(),
            ],
        ]);
    }

    public function store(StorePersonnelRequest $request): JsonResponse
    {
        $personnel = Personnel::query()->create($request->validated());

        return response()->json([
            'success' => true,
            'message' => 'پرسنل با موفقیت ثبت شد.',
            'data' => new PersonnelResource($personnel),
        ], 201);
    }

    public function show(Personnel $personnel): JsonResponse
    {
        return response()->json([
            'success' => true,
            'message' => 'اطلاعات پرسنل دریافت شد.',
            'data' => new PersonnelResource($personnel),
        ]);
    }

    public function update(UpdatePersonnelRequest $request, Personnel $personnel): JsonResponse
    {
        $personnel->update($request->validated());

        return response()->json([
            'success' => true,
            'message' => 'اطلاعات پرسنل با موفقیت بروزرسانی شد.',
            'data' => new PersonnelResource($personnel->fresh()),
        ]);
    }

    public function destroy(Personnel $personnel): JsonResponse
    {
        $personnel->delete();

        return response()->json([
            'success' => true,
            'message' => 'پرسنل با موفقیت حذف شد.',
        ]);
    }
}

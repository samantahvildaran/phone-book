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
        $limit = (int) $request->query('limit', $request->query('per_page', 50));
        $limit = $limit > 0 ? min($limit, 100) : 50;

        $query = Personnel::query()->latest('id');

        if ($request->has('ids')) {
            $ids = array_slice(array_values(array_filter(explode(',', (string) $request->query('ids')), static fn ($id) => ctype_digit($id) && (int) $id > 0)), 0, 100);
            $query->whereIn('id', $ids);
        }

        if ($search !== '') {
            $search = \App\Support\CatalogSearch::normalize($search);
            $query->where(function ($q) use ($search) {
                $q->whereRaw(\App\Support\CatalogSearch::column('full_name') . " LIKE ? ESCAPE '!'", [\App\Support\CatalogSearch::pattern($search)]);
                $q->orWhereRaw(\App\Support\CatalogSearch::column('phone') . " LIKE ? ESCAPE '!'", [\App\Support\CatalogSearch::pattern($search)]);
                $q->orWhereRaw(\App\Support\CatalogSearch::column('position') . " LIKE ? ESCAPE '!'", [\App\Support\CatalogSearch::pattern($search)]);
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

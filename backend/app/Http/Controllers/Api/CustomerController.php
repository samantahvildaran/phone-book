<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\QuickStoreCustomerRequest;
use App\Http\Requests\StoreCustomerRequest;
use App\Http\Requests\UpdateCustomerRequest;
use App\Http\Resources\CustomerResource;
use App\Models\Customer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CustomerController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $search = trim((string) $request->query('search', ''));
        $limit = (int) $request->query('limit', 30);

        $limit = $limit > 0 ? min($limit, 100) : 30;

        $query = Customer::query()
            ->with(['creator:id,name,username', 'service:id,name'])
            ->latest('id');

        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('first_name', 'like', "%{$search}%")
                    ->orWhere('last_name', 'like', "%{$search}%")
                    ->orWhereRaw(
                        "CONCAT(COALESCE(first_name, ''), ' ', COALESCE(last_name, '')) like ?",
                        ["%{$search}%"]
                    )
                    ->orWhere('mobile', 'like', "%{$search}%")
                    ->orWhere('phone', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%")
                    ->orWhere('company', 'like', "%{$search}%")
                    ->orWhere('acquaintance_type', 'like', "%{$search}%")
                    ->orWhere('address', 'like', "%{$search}%")
                    ->orWhere('description', 'like', "%{$search}%");
            });
        }

        $customers = $query->paginate($limit);

        return response()->json([
            'success' => true,
            'message' => 'لیست مشتریان با موفقیت دریافت شد.',
            'data' => CustomerResource::collection($customers->items()),
            'meta' => [
                'currentPage' => $customers->currentPage(),
                'lastPage' => $customers->lastPage(),
                'perPage' => $customers->perPage(),
                'total' => $customers->total(),
            ],
        ]);
    }

    public function quickStore(QuickStoreCustomerRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $customer = Customer::create([
            'first_name' => $validated['first_name'],
            'last_name' => $validated['last_name'] ?? null,
            'mobile' => $validated['mobile'],
            'phone' => $validated['phone'] ?? null,
            'email' => $validated['email'] ?? null,
            'company' => $validated['company'] ?? null,
            'customer_type' => $validated['customer_type'] ?? 'bronze',
            'created_by' => $request->user()?->id,
        ]);

        $customer->load('creator:id,name,username');

        return response()->json([
            'success' => true,
            'message' => 'مشتری با فرم سریع با موفقیت ثبت شد.',
            'data' => new CustomerResource($customer),
        ], 201);
    }

    public function store(StoreCustomerRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $customer = Customer::create([
            'first_name' => $validated['first_name'],
            'last_name' => $validated['last_name'] ?? null,
            'mobile' => $validated['mobile'],
            'phone' => $validated['phone'] ?? null,
            'email' => $validated['email'] ?? null,
            'company' => $validated['company'] ?? null,
            'acquaintance_type' => $validated['acquaintance_type'] ?? null,
            'address' => $validated['address'] ?? null,
            'birth_date' => $validated['birth_date'] ?? null,
            'first_purchase_date' => $validated['first_purchase_date'] ?? null,
            'first_service_date' => $validated['first_service_date'] ?? null,
            'customer_type' => $validated['customer_type'] ?? 'bronze',
            'service_id' => $validated['service_id'] ?? null,
            'description' => $validated['description'] ?? null,
            'created_by' => $request->user()?->id,
        ]);

        $customer->load(['creator:id,name,username', 'service:id,name']);

        return response()->json([
            'success' => true,
            'message' => 'مشتری با موفقیت ثبت شد.',
            'data' => new CustomerResource($customer),
        ], 201);
    }

    public function show(Customer $customer): JsonResponse
    {
        $customer->loadMissing(['creator:id,name,username', 'service:id,name']);

        $purchases = method_exists($customer, 'purchases')
            ? $customer->purchases()->latest('id')->get()
            : [];

        $serviceRequests = method_exists($customer, 'serviceRequests')
            ? $customer->serviceRequests()->with('service')->latest('id')->get()
            : [];

        $smsLogs = method_exists($customer, 'smsLogs')
            ? $customer->smsLogs()->latest('id')->get()
            : [];

        return response()->json([
            'success' => true,
            'message' => 'اطلاعات مشتری دریافت شد.',
            'data' => [
                'customer' => new CustomerResource($customer),
                'purchases' => $purchases,
                'serviceRequests' => $serviceRequests,
                'smsLogs' => $smsLogs,
            ],
        ]);
    }

    public function update(UpdateCustomerRequest $request, Customer $customer): JsonResponse
    {
        $validated = $request->validated();

        $customer->update([
            'first_name' => $validated['first_name'],
            'last_name' => $validated['last_name'] ?? null,
            'mobile' => $validated['mobile'],
            'phone' => $validated['phone'] ?? null,
            'email' => $validated['email'] ?? null,
            'company' => $validated['company'] ?? null,
            'acquaintance_type' => $validated['acquaintance_type'] ?? null,
            'address' => $validated['address'] ?? null,
            'birth_date' => $validated['birth_date'] ?? null,
            'first_purchase_date' => $validated['first_purchase_date'] ?? null,
            'first_service_date' => $validated['first_service_date'] ?? null,
            'customer_type' => $validated['customer_type'] ?? 'bronze',
            'service_id' => $validated['service_id'] ?? null,
            'description' => $validated['description'] ?? null,
        ]);

        $customer->load(['creator:id,name,username', 'service:id,name']);

        return response()->json([
            'success' => true,
            'message' => 'اطلاعات مشتری با موفقیت بروزرسانی شد.',
            'data' => new CustomerResource($customer),
        ]);
    }

    public function destroy(Customer $customer): JsonResponse
    {
        $customer->delete();

        return response()->json([
            'success' => true,
            'message' => 'مشتری با موفقیت حذف شد.',
        ]);
    }
}

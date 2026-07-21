<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\CustomerResource;
use App\Services\AsteriskService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Throwable;

class VoipController extends Controller
{
    public function incoming(AsteriskService $asterisk): JsonResponse
    {
        try {
            $call = $asterisk->pollIncomingCall();
        } catch (Throwable $exception) {
            Log::warning('Asterisk AMI polling failed', ['message' => $exception->getMessage()]);

            return response()->json([
                'success' => false,
                'message' => 'ارتباط با مرکز تلفن برقرار نشد.',
                'data' => null,
            ], 503);
        }

        if (! $call) {
            return response()->json([
                'success' => true,
                'message' => 'تماس ورودی وجود ندارد.',
                'data' => null,
            ]);
        }

        $deduplicationKey = 'voip-incoming:'.($call['unique_id'] ?: $call['number']);
        $isNew = Cache::add($deduplicationKey, true, now()->addSeconds(20));
        $customer = $asterisk->findCustomer($call['number']);

        return response()->json([
            'success' => true,
            'message' => 'تماس ورودی دریافت شد.',
            'data' => [
                ...$call,
                'is_new' => $isNew,
                'customer' => $customer ? new CustomerResource($customer) : null,
            ],
        ]);
    }

    public function lookup(Request $request, AsteriskService $asterisk): JsonResponse
    {
        $validated = $request->validate([
            'number' => ['required', 'string', 'max:30'],
        ]);
        $number = $asterisk->normalizePhone($validated['number']);
        $customer = $asterisk->findCustomer($number);

        return response()->json([
            'success' => true,
            'data' => [
                'number' => $number,
                'customer' => $customer ? new CustomerResource($customer) : null,
            ],
        ]);
    }

    public function call(Request $request, AsteriskService $asterisk): JsonResponse
    {
        $validated = $request->validate([
            'to' => ['required', 'string', 'max:30', 'regex:/^[0-9+*#\s()-]+$/'],
            'from' => ['required', 'string', 'max:10', 'regex:/^\d+$/'],
        ]);

        try {
            $asterisk->originate($validated['to'], $validated['from']);
        } catch (Throwable $exception) {
            Log::warning('Asterisk outbound call failed', ['message' => $exception->getMessage()]);

            return response()->json([
                'success' => false,
                'message' => $exception->getMessage(),
            ], 502);
        }

        return response()->json([
            'success' => true,
            'message' => 'درخواست تماس با موفقیت به مرکز تلفن ارسال شد.',
            'data' => [
                'to' => $asterisk->normalizePhone($validated['to']),
                'from' => $validated['from'],
                'status' => 'dialing',
            ],
        ]);
    }
}

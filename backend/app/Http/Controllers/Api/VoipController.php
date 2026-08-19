<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\VoipCallRequest;
use App\Http\Requests\VoipLookupRequest;
use App\Http\Resources\CustomerResource;
use App\Services\AsteriskService;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Throwable;

class VoipController extends Controller
{
    public function incoming(AsteriskService $asterisk): JsonResponse
    {
        try {
            // از cache بخون (از listener دائمی پر میشه)
            $cachedCalls = Cache::get('voip-incoming:all', []);

            // اگه cache خالی بود، polling قدیمی رو تست کن (fallback)
            if (empty($cachedCalls)) {
                $call = $asterisk->pollIncomingCall();
                if ($call) {
                    return response()->json([
                        'success' => true,
                        'message' => 'تماس ورودی دریافت شد.',
                        'data' => [
                            ...$call,
                            'is_new' => true,
                            'customer' => $asterisk->findCustomer($call['number'])
                                ? new CustomerResource($asterisk->findCustomer($call['number']))
                                : null,
                        ],
                    ]);
                }

                return response()->json([
                    'success' => true,
                    'message' => 'تماس ورودی وجود ندارد.',
                    'data' => null,
                ]);
            }

            // از cache بخون
            $call = array_shift($cachedCalls);
            Cache::put('voip-incoming:all', $cachedCalls, now()->addSeconds(30));

            $customer = $asterisk->findCustomer($call['number']);

            return response()->json([
                'success' => true,
                'message' => 'تماس ورودی دریافت شد.',
                'data' => [
                    ...$call,
                    'is_new' => true,
                    'customer' => $customer ? new CustomerResource($customer) : null,
                ],
            ]);
        } catch (Throwable $exception) {
            Log::warning('Asterisk incoming call check failed', ['message' => $exception->getMessage()]);

            return response()->json([
                'success' => false,
                'message' => 'ارتباط با مرکز تلفن برقرار نشد.',
                'data' => null,
            ], 503);
        }
    }

    public function lookup(VoipLookupRequest $request, AsteriskService $asterisk): JsonResponse
    {
        $number = $asterisk->normalizePhone($request->validated('number'));
        $customer = $asterisk->findCustomer($number);

        return response()->json([
            'success' => true,
            'data' => [
                'number' => $number,
                'customer' => $customer ? new CustomerResource($customer) : null,
            ],
        ]);
    }

    public function call(VoipCallRequest $request, AsteriskService $asterisk): JsonResponse
    {
        $validated = $request->validated();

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
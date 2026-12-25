<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\VoipCallRequest;
use App\Http\Requests\VoipLookupRequest;
use App\Http\Resources\CustomerResource;
use App\Services\AsteriskService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Throwable;

class VoipController extends Controller
{
    public function incoming(Request $request, AsteriskService $asterisk): JsonResponse
    {
        try {
            $after = (string) $request->query('after', '');
            $calls = array_values(array_filter(Cache::get('voip-incoming:all', []), fn ($call) => ($call['received_at'] ?? 0) >= time() - 60));
            $index = 0;
            foreach ($calls as $position => $candidate) {
                if ((string) ($candidate['unique_id'] ?? '') === $after && $after !== '') {
                    $index = $position + 1;
                    break;
                }
            }
            $call = $calls[$index] ?? null;
            if (!$call && !Cache::has('voip-incoming:heartbeat')) {
                $fallback = $asterisk->pollIncomingCall();
                if ($fallback && (string) (($fallback['unique_id'] ?? null) ?: $fallback['number']) !== $after) {
                    $call = $fallback;
                }
            }
            if (!$call) {
                return response()->json(['success' => true, 'message' => 'تماس ورودی وجود ندارد.', 'data' => null]);
            }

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
            return response()->json(['success' => false, 'message' => 'ارتباط با مرکز تلفن برقرار نشد.', 'data' => null], 503);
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
<?php

namespace App\Services;

use App\Models\SmsSetting;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;
use Throwable;

/** 1b1 SMS Hub API client. */
class SmsHubService
{
    public const DEFAULT_BASE_URL = 'https://smsapi.1b1.ir';
    public const REQUIRED_FOOTER = 'لغو11';

    public function sendPattern(SmsSetting $settings, string $kind, string $mobile, array $variables): string
    {
        if (!$settings->sms_enabled) throw new SmsHubException('ارسال پیامک از بخش تنظیمات غیرفعال شده است.', clientStatus: 422);
        $patternId = trim((string) ($settings->{$kind . '_pattern_code'} ?? ''));
        if ($patternId === '') {
            throw new SmsHubException('کد پترن برای این نوع پیامک تنظیم نشده است.', clientStatus: 422);
        }

        $configured = preg_split('/\s*,\s*/', (string) ($settings->{$kind . '_pattern_variables'} ?? ''), -1, PREG_SPLIT_NO_EMPTY) ?: [];
        $parameters = array_map(static fn (string $name): string => (string) ($variables[$name] ?? ''), $configured);
        $destination = self::toInternationalMobile($mobile);
        if (!preg_match('/^989\d{9}$/', $destination)) {
            throw new SmsHubException('شماره موبایل گیرنده معتبر نیست.', clientStatus: 422);
        }

        $response = $this->patternRequest($settings, 'POST', '/api/patternMessage/send?returnLongId=true', [
            'destinations' => [$destination],
            'parameters' => $parameters,
            'patternId' => $patternId,
        ]);

        return $this->readMessageId($response);
    }

    public function sendDirect(SmsSetting $settings, string $mobile, string $message): string
    {
        if (!$settings->sms_enabled) throw new SmsHubException('ارسال پیامک از بخش تنظیمات غیرفعال شده است.', clientStatus: 422);
        $message = trim($message);
        if ($message === '') throw new SmsHubException('متن پیامک خالی است.', clientStatus: 422);
        $message = self::withRequiredFooter($message);
        $destination = self::toInternationalMobile($mobile);
        if (!preg_match('/^989\d{9}$/', $destination)) throw new SmsHubException('شماره موبایل گیرنده معتبر نیست.', clientStatus: 422);
        $source = self::publicSourceAddress($settings);
        if ($source === '') throw new SmsHubException('شماره فرستنده 1b1 در تنظیمات وارد نشده است.', clientStatus: 422);
        $response = $this->request($settings, 'POST', '/api/message/send', [[
            'sourceAddress' => $source, 'destinationAddress' => $destination, 'messageText' => $message,
        ]]);
        return $this->readMessageId($response);
    }

    /** Send one text to multiple recipients using the documented bulk endpoint. */
    public function sendBulk(SmsSetting $settings, array $mobiles, string $message): array
    {
        if (!$settings->sms_enabled) throw new SmsHubException('ارسال پیامک از بخش تنظیمات غیرفعال شده است.', clientStatus: 422);
        $message = trim($message);
        if ($message === '') throw new SmsHubException('متن پیامک خالی است.', clientStatus: 422);
        $source = self::publicSourceAddress($settings);
        $destinations = array_values(array_unique(array_map([self::class, 'toInternationalMobile'], $mobiles)));
        if ($source === '' || !$destinations || count(array_filter($destinations, fn ($number) => !preg_match('/^989\d{9}$/', $number))) > 0) {
            throw new SmsHubException('شماره فرستنده یا گیرندگان پیامک معتبر نیستند.', clientStatus: 422);
        }
        $response = $this->request($settings, 'POST', '/api/message/bulk', [
            'sourceAddress' => $source,
            'destinationAddress' => $destinations,
            'messageText' => self::withRequiredFooter($message),
        ]);
        return $this->readMessageIds($response);
    }

    public function send(SmsSetting $settings, string $kind, string $mobile, string $message, array $variables = []): string
    {
        // Automatic welcome and after-call messages use the configured pattern
        // whenever a pattern code exists. Manual and campaign sends keep their
        // existing mode and endpoints.
        if (($settings->sms_mode ?? 'direct') === 'pattern'
            && filled($settings->{$kind . '_pattern_code'} ?? null)
            && in_array($kind, ['welcome', 'after_call', 'manual'], true)) {
            return $this->sendPattern($settings, $kind, $mobile, $variables);
        }
        return $this->sendDirect($settings, $mobile, $message);
    }

    public static function publicSourceAddress(SmsSetting $settings): string
    {
        return trim((string) ($settings->public_source_address
            ?: $settings->source_address
            ?: config('services.sms.source_address', '')));
    }

    public function checkConnection(SmsSetting $settings): string
    {
        $response = $this->request($settings, 'GET', '/api/user/userinfo');
        $payload = $response->json();
        if (!is_array($payload)) throw new SmsHubException('پاسخ معتبری از اطلاعات حساب 1b1 دریافت نشد.', httpStatus: $response->status());
        $data = $payload['data'] ?? $payload['Data'] ?? $payload;
        foreach (['credit', 'balance', 'userBalance', 'Balance', 'Credit', 'creditAmount'] as $key) {
            if (is_array($data) && isset($data[$key]) && is_scalar($data[$key])) return (string) $data[$key];
        }
        return 'متصل';
    }

    /** @return array<int, mixed> */
    public function getDlr(SmsSetting $settings, array $messageIds): array
    {
        $response = $this->request($settings, 'POST', '/api/message/getdlr?returnLongId=true', array_values($messageIds));
        $payload = $response->json();
        $this->assertSucceeded($payload, $response);
        return is_array($payload) ? ($payload['data'] ?? $payload['Data'] ?? []) : [];
    }

    /** @return array<int, mixed> */
    public function getMo(SmsSetting $settings): array
    {
        $response = $this->request($settings, 'GET', '/api/message/getmo');
        $payload = $response->json();
        $this->assertSucceeded($payload, $response);
        return is_array($payload) ? ($payload['data'] ?? $payload['Data'] ?? []) : [];
    }

    public static function normalizeMobile(string $mobile): string
    {
        $mobile = strtr(trim($mobile), ['۰'=>'0','۱'=>'1','۲'=>'2','۳'=>'3','۴'=>'4','۵'=>'5','۶'=>'6','۷'=>'7','۸'=>'8','۹'=>'9']);
        $mobile = preg_replace('/\D+/', '', $mobile) ?? '';
        if (preg_match('/^00989\d{9}$/', $mobile)) return '0' . substr($mobile, 4);
        if (preg_match('/^989\d{9}$/', $mobile)) return '0' . substr($mobile, 2);
        // Legacy Asterisk records may contain the outbound prefix 9 before 09xxxxxxxxx.
        if (preg_match('/^9\d{11}$/', $mobile)) return substr($mobile, 1);
        if (preg_match('/^9\d{9}$/', $mobile)) return '0' . $mobile;
        return $mobile;
    }

    public static function withRequiredFooter(string $message): string
    {
        $message = trim($message);
        if ($message === '') return self::REQUIRED_FOOTER;
        if (preg_match('/(?:^|\s)لغو11\s*$/u', $message)) return $message;
        return $message . "\n" . self::REQUIRED_FOOTER;
    }

    private static function toInternationalMobile(string $mobile): string
    {
        $normalized = self::normalizeMobile($mobile);
        return str_starts_with($normalized, '0') ? '98' . substr($normalized, 1) : $normalized;
    }

    private function request(SmsSetting $settings, string $method, string $path, ?array $json = null): Response
    {
        $base = rtrim((string) ($settings->api_base_url ?: self::DEFAULT_BASE_URL), '/');
        if (!preg_match('#^https://smsapi\.1b1\.ir$#i', $base)) throw new SmsHubException('آدرس API باید https://smsapi.1b1.ir باشد.', clientStatus: 422);
        $username = trim((string) ($settings->api_username ?? ''));
        $password = (string) ($settings->api_password ?? '');
        $apiKey = trim((string) ($settings->api_token ?? ''));
        if ($username === '' || $password === '') throw new SmsHubException('API Key و Password سامانه 1b1 را وارد کنید.', clientStatus: 422);
        $timeout = max(1, min(120, (int) ($settings->api_timeout ?: 15)));
        try {
            $headers = [
                'Content-Type' => 'application/json',
                'Authorization' => 'Basic ' . base64_encode($username . ':' . $password),
            ];
            if ($apiKey !== '') $headers['X-API-Key'] = $apiKey;
            $request = Http::acceptJson()->timeout($timeout)->withHeaders($headers);
            $response = $method === 'GET' ? $request->get($base . $path) : $request->post($base . $path, $json ?? []);
        } catch (ConnectionException) {
            throw new SmsHubException('اتصال به سامانه 1b1 برقرار نشد یا مهلت درخواست تمام شد.', clientStatus: 503);
        } catch (Throwable $e) {
            throw new SmsHubException('خطای ارتباط با سامانه 1b1: ' . $e->getMessage(), clientStatus: 503);
        }
        if ($response->failed()) {
            $body = trim((string) $response->body());
            throw new SmsHubException('سامانه 1b1 درخواست را نپذیرفت (HTTP ' . $response->status() . ').' . ($body !== '' ? ' ' . mb_substr($body, 0, 300) : ''), httpStatus: $response->status());
        }
        return $response;
    }

    private function patternRequest(SmsSetting $settings, string $method, string $path, ?array $json = null): Response
    {
        $base = rtrim((string) ($settings->api_base_url ?: self::DEFAULT_BASE_URL), '/');
        if (!preg_match('#^https://smsapi\.1b1\.ir$#i', $base)) {
            throw new SmsHubException('آدرس API باید https://smsapi.1b1.ir باشد.', clientStatus: 422);
        }

        $username = trim((string) ($settings->api_username ?? ''));
        $password = (string) ($settings->api_password ?? '');
        $apiKey = trim((string) ($settings->api_token ?? ''));
        if ($username === '' || $password === '') {
            throw new SmsHubException('API Key و Password سامانه 1b1 را وارد کنید.', clientStatus: 422);
        }

        $timeout = max(1, min(120, (int) ($settings->api_timeout ?: 15)));
        try {
            $tokenHeaders = ['Accept' => 'application/json'];
            if ($apiKey !== '') $tokenHeaders['X-API-Key'] = $apiKey;
            $tokenResponse = Http::asForm()
                ->acceptJson()
                ->timeout($timeout)
                ->withHeaders($tokenHeaders)
                ->post($base . '/connect/token', [
                    'scope' => 'ApiPatternAccess',
                    'username' => $username,
                    'password' => $password,
                ]);
        } catch (ConnectionException) {
            throw new SmsHubException('اتصال به سامانه 1b1 برقرار نشد یا مهلت درخواست تمام شد.', clientStatus: 503);
        } catch (Throwable $e) {
            throw new SmsHubException('خطای ارتباط با سامانه 1b1: ' . $e->getMessage(), clientStatus: 503);
        }

        if ($tokenResponse->failed()) {
            throw new SmsHubException('دریافت توکن دسترسی پترن از سامانه 1b1 ناموفق بود (HTTP ' . $tokenResponse->status() . ').', httpStatus: $tokenResponse->status());
        }

        $tokenPayload = $tokenResponse->json();
        $accessToken = is_array($tokenPayload) ? (string) ($tokenPayload['access_token'] ?? '') : '';
        if ($accessToken === '') {
            throw new SmsHubException('توکن دسترسی پترن از سامانه 1b1 دریافت نشد.', httpStatus: $tokenResponse->status());
        }

        try {
            $headers = [
                'Content-Type' => 'application/json',
                'Authorization' => 'Bearer ' . $accessToken,
                'scope' => 'ApiPatternAccess',
            ];
            if ($apiKey !== '') $headers['X-API-Key'] = $apiKey;
            $request = Http::acceptJson()->timeout($timeout)->withHeaders($headers);
            $response = $method === 'GET' ? $request->get($base . $path) : $request->post($base . $path, $json ?? []);
        } catch (ConnectionException) {
            throw new SmsHubException('اتصال به سامانه 1b1 برقرار نشد یا مهلت درخواست تمام شد.', clientStatus: 503);
        } catch (Throwable $e) {
            throw new SmsHubException('خطای ارتباط با سامانه 1b1: ' . $e->getMessage(), clientStatus: 503);
        }

        if ($response->failed()) {
            $body = trim((string) $response->body());
            throw new SmsHubException('سامانه 1b1 درخواست پترن را نپذیرفت (HTTP ' . $response->status() . ').' . ($body !== '' ? ' ' . mb_substr($body, 0, 300) : ''), httpStatus: $response->status());
        }

        return $response;
    }

    private function readMessageId(Response $response): string
    {
        $payload = $response->json();
        $this->assertSucceeded($payload, $response);
        $id = is_array($payload) ? $this->findScalar($payload, ['id', 'messageId', 'messageID', 'message_id', 'MessageId', 'data', 'Data']) : null;
        if ($id === null && trim($response->body()) !== '') $id = trim($response->body(), " \t\n\r\0\x0B\"");
        if ($id === null || $id === '') throw new SmsHubException('شناسهٔ ارسال از سامانه 1b1 دریافت نشد.', httpStatus: $response->status());
        return (string) $id;
    }

    private function readMessageIds(Response $response): array
    {
        $payload = $response->json();
        $this->assertSucceeded($payload, $response);
        $data = is_array($payload) ? ($payload['data'] ?? $payload['Data'] ?? []) : [];
        $ids = [];
        foreach (is_array($data) ? $data : [$data] as $item) {
            if (is_scalar($item)) $ids[] = (string) $item;
            elseif (is_array($item)) foreach (['value', 'Value', 'id', 'Id', 'key', 'Key'] as $key) if (isset($item[$key])) { $ids[] = (string) $item[$key]; break; }
        }
        if (!$ids) throw new SmsHubException('شناسهٔ ارسال از سامانه 1b1 دریافت نشد.', httpStatus: $response->status());
        return $ids;
    }

    private function assertSucceeded(mixed $payload, Response $response): void
    {
        if (!is_array($payload)) return;
        $succeeded = $payload['succeeded'] ?? $payload['Succeeded'] ?? true;
        if ($succeeded === false || (isset($payload['resultCode']) && (int) $payload['resultCode'] !== 100)) {
            $message = (string) ($payload['message'] ?? $payload['Message'] ?? 'درخواست توسط سامانه 1b1 رد شد.');
            $code = isset($payload['resultCode']) ? (string) $payload['resultCode'] : null;
            throw new SmsHubException($message . ($code ? ' (کد ' . $code . ')' : ''), providerCode: $code, httpStatus: $response->status());
        }
    }

    private function findScalar(array $value, array $keys): mixed
    {
        foreach ($keys as $key) {
            if (array_key_exists($key, $value) && is_scalar($value[$key])) return $value[$key];
            if (array_key_exists($key, $value) && is_array($value[$key])) {
                $first = $value[$key][0] ?? null;
                if (is_scalar($first)) return $first;
                if (is_array($first)) return $this->findScalar($first, ['value', 'Value', 'id', 'Id', 'key', 'Key']);
            }
        }
        foreach ($value as $child) if (is_array($child)) { $found = $this->findScalar($child, $keys); if ($found !== null) return $found; }
        return null;
    }
}

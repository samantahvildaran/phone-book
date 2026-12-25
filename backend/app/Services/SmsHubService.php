<?php

namespace App\Services;

use App\Models\SmsSetting;
use App\Models\CustomerPhone;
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
        $this->assertSucceeded($payload, $response);
        if (!is_array($payload)) throw new SmsHubException('پاسخ معتبری از اطلاعات حساب 1b1 دریافت نشد.', httpStatus: $response->status());
        $data = $payload['data'] ?? $payload['Data'] ?? $payload;
        foreach (['credit', 'balance', 'userBalance', 'Balance', 'Credit', 'creditAmount'] as $key) {
            if (is_array($data) && isset($data[$key]) && is_scalar($data[$key])) return (string) $data[$key];
        }
        throw new SmsHubException('موجودی حساب در پاسخ سرویس مشخص نیست.');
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
        return CustomerPhone::local($mobile);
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
            throw new SmsHubException('خطای ارتباط با سامانه 1b1.', clientStatus: 503);
        }
        if ($response->failed()) {
            $this->assertSucceeded($response->json(), $response);
            $body = trim((string) $response->body());
            throw new SmsHubException('سامانه 1b1 درخواست را نپذیرفت (HTTP ' . $response->status() . ').', httpStatus: $response->status());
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
            throw new SmsHubException('خطای ارتباط با سامانه 1b1.', clientStatus: 503);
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
            throw new SmsHubException('خطای ارتباط با سامانه 1b1.', clientStatus: 503);
        }

        if ($response->failed()) {
            $this->assertSucceeded($response->json(), $response);
            $body = trim((string) $response->body());
            throw new SmsHubException('سامانه 1b1 درخواست پترن را نپذیرفت (HTTP ' . $response->status() . ').', httpStatus: $response->status());
        }

        return $response;
    }

    public static function sendError(string $code): string
    {
        return match ($code) {
            '0' => 'خطا در ارسال پیامک',
            '-1' => 'اعتبار پنل پیامک کافی نیست',
            '-2' => 'خطای سرور پیامک',
            '-3' => 'حساب کاربری غیرفعال است',
            '-4' => 'حساب کاربری منقضی شده است',
            '-5' => 'نام کاربری یا رمز عبور اشتباه است',
            '-6' => 'خطا در احراز هویت',
            '-7' => 'سرور مشغول است',
            '-8' => 'شماره گیرنده در لیست سیاه است',
            '-9' => 'محدودیت ارسال روزانه',
            '-10' => 'محدودیت سرعت ارسال',
            '-11' => 'شماره فرستنده نامعتبر است',
            '-12' => 'شماره گیرنده نامعتبر است؛ شماره موبایل مشتری را بررسی کنید',
            '-13' => 'اپراتور گیرنده نامعتبر است',
            '-14' => 'شبکه در دسترس نیست',
            '-15' => 'شماره فرستنده غیرفعال است',
            '-16' => 'فرمت شماره فرستنده اشتباه است',
            '-17' => 'تعرفه ارسال تعریف نشده است',
            '-18' => 'IP فرستنده نامعتبر است',
            '-19' => 'الگوی ارسال نامعتبر است',
            '-20' => 'شماره فرستنده منقضی شده است',
            '-21' => 'متن پیام حاوی لینک است',
            '-22' => 'پورت نامعتبر است',
            '-23' => 'متن پیام بیش از حد طولانی است',
            '-24' => 'متن پیام حاوی کلمات فیلترشده است',
            '-25' => 'نوع Reference نامعتبر است',
            '-26' => 'داده UDH نامعتبر است',
            '-27' => 'محدودیت ارسال ماهانه',
            '-28' => 'کدینگ داده مجاز نیست',
            default => 'کد خطای ناشناخته ارسال: ' . $code,
        };
    }

    private static function resultError(string $code): string
    {
        return match ($code) {
            '101' => 'خطا در دیتابیس',
            '102' => 'خطا در مخزن داده',
            '103' => 'خطا در مدل داده',
            '104' => 'خطا در اتصال API',
            '105' => 'سرویس در دسترس نیست',
            '106' => 'ایمیل تأیید نشده است',
            '107' => 'کاربر یافت نشد',
            '108' => 'آیتم تکراری است',
            '109' => 'آیتم یافت نشد',
            '110' => 'امکان ایجاد خروجی API نیست',
            '111' => 'خطا در نگاشت داده',
            '112' => 'خطای عمومی سرویس',
            '113' => 'خطای وب‌سرویس',
            '114' => 'خطا در دریافت توکن',
            '115' => 'خطا در دریافت تنظیمات',
            '116' => 'هدر درخواست نامعتبر است',
            '117' => 'بدنه درخواست نامعتبر است',
            '118' => 'محدودیت نرخ ارسال',
            '119' => 'تعرفه کاربر تعریف نشده است',
            '120' => 'محدودیت ارسال روزانه',
            '121' => 'محدودیت ارسال ماهانه',
            '122' => 'ارسال فقط به لیست سفید مجاز است',
            '123' => 'نام قالب لیست سفید الزامی است',
            '124' => 'متن لیست سفید الزامی است',
            '125' => 'قالب لیست سفید یافت نشد',
            default => 'درخواست توسط سامانه پیامک رد شد (کد ' . $code . ').',
        };
    }

    public static function validateMessageId(mixed $id): string
    {
        if (is_int($id) || is_string($id)) {
            $id = trim((string) $id);
            if (preg_match('/^(?:-\d+|0+)$/D', $id)) {
                throw new SmsHubException(self::sendError($id), providerCode: $id);
            }
            // Long IDs and documented hexadecimal UIDs (also UUIDs).
            if (preg_match('/^(?:[1-9]\d*|[a-fA-F0-9]{24}|[a-fA-F0-9]{8}(?:-[a-fA-F0-9]{4}){3}-[a-fA-F0-9]{12})$/D', $id)) return $id;
        }
        throw new SmsHubException('شناسه معتبر ارسال دریافت نشد؛ وضعیت ارسال نامشخص است. پیش از ارسال مجدد گزارش سرویس را بررسی کنید.');
    }

    private function readMessageId(Response $response): string
    {
        $ids = $this->readMessageIds($response);
        if (count($ids) !== 1) throw new SmsHubException('تعداد شناسه‌های پاسخ با درخواست ارسال مطابقت ندارد.');
        return self::validateMessageId($ids[0]);
    }

    private function readMessageIds(Response $response): array
    {
        $payload = $response->json();
        $this->assertSucceeded($payload, $response);
        $data = is_array($payload) && !array_is_list($payload)
            ? ($payload['data'] ?? $payload['Data'] ?? $payload['messageId'] ?? $payload['id'] ?? null)
            : $payload;
        if ($data === null && preg_match('/^-?\d+$/D', trim($response->body()))) $data = trim($response->body());
        $items = is_array($data) && array_is_list($data) ? $data : [$data];
        // In API versions 2/3, key is the ID; value is operator/page count.
        return array_map(static fn ($item) => is_array($item)
            ? ($item['key'] ?? $item['Key'] ?? $item['id'] ?? $item['Id'] ?? null)
            : $item, $items);
    }

    private function assertSucceeded(mixed $payload, Response $response): void
    {
        if (!is_array($payload)) return;
        $code = $payload['resultCode'] ?? $payload['ResultCode'] ?? null;
        $success = $payload['succeeded'] ?? $payload['Succeeded'] ?? true;
        if ($success !== true || ($code !== null && (string) $code !== '100')) {
            $code = is_scalar($code) ? (string) $code : null;
            $message = $code === null || $code === '100' ? 'درخواست توسط سامانه پیامک رد شد.' : self::resultError($code);
            throw new SmsHubException($message, providerCode: $code, httpStatus: $response->status());
        }
    }
}

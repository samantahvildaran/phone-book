<?php

namespace App\Services;

use App\Models\Customer;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Cache;
use RuntimeException;

class AsteriskService
{
    public function normalizePhone(?string $number): string
    {
        $number = preg_replace('/[^\d+]/u', '', (string) $number) ?? '';

        if (str_starts_with($number, '+98')) {
            return '0' . substr($number, 3);
        }
        if (str_starts_with($number, '0098')) {
            return '0' . substr($number, 4);
        }
        if (str_starts_with($number, '98') && strlen($number) >= 12) {
            return '0' . substr($number, 2);
        }

        return ltrim($number, '+');
    }

    public function prepareOutboundNumber(string $number): string
    {
        $normalized = $this->normalizePhone($number);
        $prefix = (string) config('services.asterisk.outbound_prefix', '9');

        if (preg_match('/^\d{1,4}$/', $normalized)) {
            return $normalized;
        }

        if ($prefix !== '' && str_starts_with($normalized, $prefix)) {
            return $normalized;
        }

        return $prefix . $normalized;
    }

    public function normalizeIncomingPhone(?string $number): string
    {
        $normalized = $this->normalizePhone($number);
        $prefix = (string) config('services.asterisk.outbound_prefix', '9');

        if ($normalized === '' || preg_match('/^\d{1,4}$/', $normalized)) {
            return $normalized;
        }

        if ($prefix === '') {
            return $normalized;
        }

        return $prefix . $normalized;
    }

    public function findCustomer(string $number): ?Customer
    {
        $normalized = $this->normalizePhone($number);

        $variants = array_values(array_unique(array_filter([
            $normalized,
            str_starts_with($normalized, '0') ? '98' . substr($normalized, 1) : null,
            str_starts_with($normalized, '0') ? '+98' . substr($normalized, 1) : null,
        ])));

        return Customer::query()
            ->where(function ($query) use ($variants) {
                foreach ($variants as $variant) {
                    $query->orWhere('mobile', $variant)->orWhere('phone', $variant);
                }
            })
            ->first();
    }

    public function pollIncomingCall(): ?array
    {
        $socket = $this->connectAmi(events: true);
        $timeout = max(1, (int) config('services.asterisk.timeout', 4));

        $event = [];
        $deadline = microtime(true) + min($timeout, 3);

        while (! feof($socket) && microtime(true) < $deadline) {
            $line = fgets($socket, 4096);
            if ($line === false) {
                usleep(20000);
                continue;
            }

            $line = trim($line);

            if ($line === '') {
                if ($this->isIncomingEvent($event)) {
                    break;
                }
                $event = [];
                continue;
            }

            if (str_contains($line, ':')) {
                [$key, $value] = explode(':', $line, 2);
                $event[trim($key)] = trim($value);
            }
        }

        $this->logoffAmi($socket);

        if (! $this->isIncomingEvent($event)) {
            return null;
        }

        $number = $this->normalizeIncomingPhone($event['CallerIDNum'] ?? '');

        return $number === '' ? null : [
            'number' => $number,
            'unique_id' => $event['Uniqueid'] ?? $event['Linkedid'] ?? null,
            'extension' => $event['Exten'] ?? $event['Extension'] ?? null,
            'channel' => $event['Channel'] ?? null,
            'status' => 'ringing',
        ];
    }
    /**
     * Listen to AMI events forever (for daemon mode)
     * Calls $callback when incoming call detected
     */
    public function listenForIncomingCalls(callable $callback): void
    {
        $socket = $this->connectAmi(events: true);

        $this->log("AMI connected, listening for events...");

        $event = [];

        while (!feof($socket)) {
            $line = fgets($socket, 4096);

            if ($line === false) {
                usleep(10000);
                continue;
            }

            $line = trim($line);

            if ($line === '') {
                if (!empty($event) && $this->isIncomingEvent($event)) {
                    $number = $this->normalizeIncomingPhone($event['CallerIDNum'] ?? '');

                    if ($number !== '') {
                        $call = [
                            'number' => $number,
                            'unique_id' => $event['Uniqueid'] ?? $event['Linkedid'] ?? null,
                            'extension' => $event['Exten'] ?? $event['Extension'] ?? null,
                            'channel' => $event['Channel'] ?? null,
                            'status' => 'ringing',
                        ];

                        $callback($call);
                    }
                }
                $event = [];
                continue;
            }

            if (str_contains($line, ':')) {
                [$key, $value] = explode(':', $line, 2);
                $event[trim($key)] = trim($value);
            }
        }

        $this->logoffAmi($socket);
    }

    private function log(string $message): void
    {
        if (app()->runningInConsole()) {
            echo "[" . date('H:i:s') . "] {$message}\n";
        }
    }

    public function originate(string $to, string $from): void
    {
        $mode = strtolower((string) config('services.asterisk.outbound_mode', 'ami'));

        if ($mode === 'http') {
            $this->originateViaHttp($to, $from);
            return;
        }

        $this->originateViaAmi($to, $from);
    }

    /**
     * تشخیص نوع from:
     * - داخلی (1-4 رقم) → SIP/{ext} (اپراتور در دفتر)
     * - موبایل (>4 رقم) → trunk/{number} (ریموت)
     */
    private function originateViaAmi(string $to, string $from): void
    {
        $destination = $this->prepareOutboundNumber($to);
        $fromClean = preg_replace('/\D/', '', $from) ?: '';
        $fromNormalized = $this->normalizePhone($fromClean);

        if ($destination === '' || $fromClean === '') {
            throw new RuntimeException('شماره مقصد یا مبدأ معتبر نیست.');
        }

        $trunk = (string) config('services.asterisk.trunk', 'SIP/GS1');
        $context = (string) config('services.asterisk.context', 'from-internal');
        $timeout = max(5, (int) config('services.asterisk.originate_timeout', 30));
        $timeoutMs = $timeout * 1000;

        // تشخیص نوع مبدأ
        if (preg_match('/^\d{1,4}$/', $fromClean)) {
            // داخلی → SIP/210
            $channelTemplate = (string) config('services.asterisk.channel_template', 'SIP/{ext}');
            $channel = str_replace('{ext}', $fromClean, $channelTemplate);
        } else {
            // موبایل → trunk/GS1/909107860475
            $fromOutbound = $this->prepareOutboundNumber($fromNormalized);
            $channel = "{$trunk}/{$fromOutbound}";
        }

        $callerId = sprintf('PhoneBook <%s>', $fromClean);

        $socket = $this->connectAmi(events: false);

        // Remote-originated calls start on the trunk and otherwise look exactly
        // like inbound calls in AMI. Mark their source before Originate is sent.
        $outboundMarker = $this->outboundMarkerKey($fromNormalized);
        Cache::put($outboundMarker, true, now()->addSeconds($timeout + 15));

        $action = "Action: Originate\r\n"
            . "Channel: {$channel}\r\n"
            . "Context: {$context}\r\n"
            . "Exten: {$destination}\r\n"
            . "Priority: 1\r\n"
            . "CallerID: {$callerId}\r\n"
            . "Timeout: {$timeoutMs}\r\n"
            . "Async: true\r\n"
            . "Variable: CALLERID(num)={$fromClean}\r\n"
            . "\r\n";

        fwrite($socket, $action);
        $response = $this->readAmiResponse($socket);
        $this->logoffAmi($socket);

        $responseText = strtolower($response);

        if (str_contains($responseText, 'response: error') || str_contains($responseText, 'message: originate failed')) {
            Cache::forget($outboundMarker);
            throw new RuntimeException('Asterisk درخواست تماس را رد کرد: ' . $this->extractAmiMessage($response));
        }

        if (! str_contains($responseText, 'response: success')) {
            Cache::forget($outboundMarker);
            throw new RuntimeException('پاسخ نامعتبر از Asterisk دریافت شد.');
        }
    }

    private function originateViaHttp(string $to, string $from): void
    {
        $url = (string) config('services.asterisk.call_url');

        if ($url === '' || ! preg_match('#^https?://[^/]+#i', $url)) {
            throw new RuntimeException('آدرس سرویس تماس Asterisk معتبر نیست.');
        }

        try {
            $request = Http::timeout(max(1, (int) config('services.asterisk.timeout', 4)));

            if (! config('services.asterisk.verify_tls', false)) {
                $request = $request->withoutVerifying();
            }

            $response = $request->get($url, [
                'to' => $this->prepareOutboundNumber($to),
                'from' => preg_replace('/\D/', '', $from),
            ]);
        } catch (ConnectionException $exception) {
            throw new RuntimeException('سرویس تماس Asterisk در دسترس نیست.', previous: $exception);
        }

        if (! $response->successful()) {
            throw new RuntimeException("سرویس تماس با خطای {$response->status()} پاسخ داد.");
        }
    }

    private function connectAmi(bool $events): mixed
    {
        $username = (string) config('services.asterisk.ami_username');
        $secret = (string) config('services.asterisk.ami_secret');
        $host = (string) config('services.asterisk.host');
        $port = (int) config('services.asterisk.ami_port', 5038);
        $timeout = max(1, (int) config('services.asterisk.timeout', 4));

        if ($host === '' || $username === '' || $secret === '') {
            throw new RuntimeException('تنظیمات AMI ناقص است.');
        }

        $socket = @fsockopen($host, $port, $errno, $error, $timeout);

        if (! $socket) {
            throw new RuntimeException("اتصال به AMI ({$host}:{$port}) برقرار نشد: {$error}");
        }

        stream_set_timeout($socket, $timeout);

        $eventsFlag = $events ? 'on' : 'off';

        fwrite($socket, "Action: Login\r\nUsername: {$username}\r\nSecret: {$secret}\r\nEvents: {$eventsFlag}\r\n\r\n");

        $login = $this->readAmiResponse($socket);

        if (! str_contains(strtolower($login), 'response: success')) {
            fclose($socket);
            throw new RuntimeException('ورود به AMI ناموفق بود: ' . $this->extractAmiMessage($login));
        }

        return $socket;
    }

    private function logoffAmi(mixed $socket): void
    {
        if (! is_resource($socket)) {
            return;
        }

        fwrite($socket, "Action: Logoff\r\n\r\n");
        fclose($socket);
    }

    private function readAmiResponse(mixed $socket): string
    {
        $buffer = '';
        $deadline = microtime(true) + max(1, (int) config('services.asterisk.timeout', 4));

        while (! feof($socket) && microtime(true) < $deadline) {
            $line = fgets($socket, 4096);

            if ($line === false) {
                usleep(20000);
                continue;
            }

            $buffer .= $line;

            if (str_ends_with($buffer, "\r\n\r\n") || str_ends_with($buffer, "\n\n")) {
                if (str_contains(strtolower($buffer), 'response:')) {
                    break;
                }
                $buffer = '';
            }
        }

        return $buffer;
    }

    private function extractAmiMessage(string $response): string
    {
        foreach (explode("\n", $response) as $line) {
            if (stripos($line, 'Message:') === 0) {
                return trim(substr($line, 8));
            }
        }

        return trim($response) !== '' ? trim($response) : 'بدون پیام';
    }

    private function isIncomingEvent(array $event): bool
    {
        $number = $event['CallerIDNum'] ?? '';
        $state = strtolower($event['ChannelStateDesc'] ?? '');
        $name = strtolower($event['Event'] ?? '');
        $extension = (string) ($event['Exten'] ?? $event['Extension'] ?? '');
        $configuredExtension = trim((string) config('services.asterisk.incoming_extension', ''));
        $channelPrefix = trim((string) config('services.asterisk.incoming_channel_prefix', ''));
        $channel = (string) ($event['Channel'] ?? '');
        $normalizedNumber = $this->normalizePhone($number);

        if ($number === '' || in_array($number, ['<unknown>', 'unknown'], true)) {
            return false;
        }

        if (preg_match('/^\d{1,4}$/', $number)) {
            return false;
        }

        if ($normalizedNumber !== '' && Cache::has($this->outboundMarkerKey($normalizedNumber))) {
            return false;
        }

        // An external dialled extension is an outbound leg, even when its
        // channel is the same trunk used for inbound calls.
        if ($extension !== '' && ! preg_match('/^\d{1,4}$/', $extension)) {
            return false;
        }

        if ($configuredExtension !== '' && $extension !== '' && $extension !== $configuredExtension) {
            return false;
        }

        if ($channelPrefix !== '' && $channel !== '') {
            if (stripos($channel, $channelPrefix) !== 0) {
                return false;
            }
        }

        return $state === 'ringing' || in_array($name, ['newstate', 'dialbegin', 'newchannel'], true);
    }

    private function outboundMarkerKey(string $number): string
    {
        return 'voip-outbound:' . $this->normalizePhone($number);
    }
}

<?php

namespace App\Services;

use App\Models\Customer;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;
use RuntimeException;

class AsteriskService
{
    public function normalizePhone(?string $number): string
    {
        $number = preg_replace('/[^\d+]/u', '', (string) $number) ?? '';

        if (str_starts_with($number, '+98')) {
            return '0'.substr($number, 3);
        }

        if (str_starts_with($number, '0098')) {
            return '0'.substr($number, 4);
        }

        if (str_starts_with($number, '98') && strlen($number) >= 12) {
            return '0'.substr($number, 2);
        }

        return ltrim($number, '+');
    }

    public function findCustomer(string $number): ?Customer
    {
        $normalized = $this->normalizePhone($number);
        $variants = array_values(array_unique(array_filter([
            $normalized,
            str_starts_with($normalized, '0') ? '98'.substr($normalized, 1) : null,
            str_starts_with($normalized, '0') ? '+98'.substr($normalized, 1) : null,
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

        $number = $this->normalizePhone($event['CallerIDNum'] ?? '');

        return $number === '' ? null : [
            'number' => $number,
            'unique_id' => $event['Uniqueid'] ?? $event['Linkedid'] ?? null,
            'extension' => $event['Exten'] ?? $event['Extension'] ?? null,
            'channel' => $event['Channel'] ?? null,
            'status' => 'ringing',
        ];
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

    private function originateViaAmi(string $to, string $from): void
    {
        $destination = $this->normalizePhone($to);
        $extension = preg_replace('/\D/', '', $from) ?: '';

        if ($destination === '' || $extension === '') {
            throw new RuntimeException('شماره مقصد یا داخلی مبدأ معتبر نیست.');
        }

        $context = (string) config('services.asterisk.context', 'from-internal');
        $channelTemplate = (string) config('services.asterisk.channel_template', 'Local/{ext}@from-internal');
        $channel = str_replace('{ext}', $extension, $channelTemplate);
        $callerId = sprintf('PhoneBook <%s>', $extension);
        $timeoutMs = max(5, (int) config('services.asterisk.originate_timeout', 30)) * 1000;

        $socket = $this->connectAmi(events: false);

        $action = "Action: Originate\r\n"
            ."Channel: {$channel}\r\n"
            ."Context: {$context}\r\n"
            ."Exten: {$destination}\r\n"
            ."Priority: 1\r\n"
            ."CallerID: {$callerId}\r\n"
            ."Timeout: {$timeoutMs}\r\n"
            ."Async: true\r\n"
            ."Variable: CALLERID(num)={$extension}\r\n"
            ."\r\n";

        fwrite($socket, $action);
        $response = $this->readAmiResponse($socket);
        $this->logoffAmi($socket);

        $responseText = strtolower($response);

        if (str_contains($responseText, 'response: error') || str_contains($responseText, 'message: originate failed')) {
            throw new RuntimeException('Asterisk درخواست تماس را رد کرد: '.$this->extractAmiMessage($response));
        }

        if (! str_contains($responseText, 'response: success')) {
            throw new RuntimeException('پاسخ نامعتبر از Asterisk دریافت شد.');
        }
    }

    private function originateViaHttp(string $to, string $from): void
    {
        $url = (string) config('services.asterisk.call_url');

        if ($url === '' || ! preg_match('#^https?://[^/]+#i', $url)) {
            throw new RuntimeException('آدرس سرویس تماس Asterisk معتبر نیست. مثال: http://IP/callpb.php');
        }

        try {
            $request = Http::timeout(max(1, (int) config('services.asterisk.timeout', 4)));

            if (! config('services.asterisk.verify_tls', false)) {
                $request = $request->withoutVerifying();
            }

            $response = $request->get($url, [
                'to' => $this->normalizePhone($to),
                'from' => preg_replace('/\D/', '', $from),
            ]);
        } catch (ConnectionException $exception) {
            throw new RuntimeException('سرویس تماس Asterisk در دسترس نیست.', previous: $exception);
        }

        if (! $response->successful()) {
            throw new RuntimeException("سرویس تماس با خطای {$response->status()} پاسخ داد.");
        }

        $body = trim($response->body());

        if (str_contains($body, '<!doctype html') || str_contains($body, '<html')) {
            throw new RuntimeException('آدرس callpb.php به صفحه وب رسیده، نه اسکریپت تماس.');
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
            throw new RuntimeException('تنظیمات AMI ناقص است. ASTERISK_HOST و Username/Secret را کامل کنید.');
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
            throw new RuntimeException('ورود به AMI ناموفق بود: '.$this->extractAmiMessage($login));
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
                // Skip the initial Asterisk banner until a Response packet arrives.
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
        $configuredExtension = (string) config('services.asterisk.incoming_extension');
        $channelPrefix = (string) config('services.asterisk.incoming_channel_prefix');
        $channel = (string) ($event['Channel'] ?? '');

        if ($number === '' || in_array($number, ['<unknown>', 'unknown'], true)) {
            return false;
        }

        if ($configuredExtension !== '' && $extension !== '' && $extension !== $configuredExtension) {
            return false;
        }

        if ($channelPrefix !== '' && $channel !== '' && ! str_starts_with($channel, $channelPrefix)) {
            return false;
        }

        return $state === 'ringing' || in_array($name, ['newstate', 'dialbegin', 'newchannel'], true);
    }
}

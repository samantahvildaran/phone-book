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
        $username = (string) config('services.asterisk.ami_username');
        $secret = (string) config('services.asterisk.ami_secret');

        if ($username === '' || $secret === '') {
            return null;
        }

        $host = (string) config('services.asterisk.host');
        $port = (int) config('services.asterisk.ami_port');
        $timeout = max(1, (int) config('services.asterisk.timeout', 4));
        $socket = @fsockopen($host, $port, $errno, $error, $timeout);

        if (! $socket) {
            throw new RuntimeException("اتصال به AMI برقرار نشد: {$error} ({$errno})");
        }

        stream_set_timeout($socket, $timeout);
        fwrite($socket, "Action: Login\r\nUsername: {$username}\r\nSecret: {$secret}\r\nEvents: on\r\n\r\n");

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

        fwrite($socket, "Action: Logoff\r\n\r\n");
        fclose($socket);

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
        $url = (string) config('services.asterisk.call_url');

        if ($url === '') {
            throw new RuntimeException('آدرس سرویس تماس Asterisk تنظیم نشده است.');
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

<?php

namespace App\Services;

use App\Models\CdrRecord;
use App\Models\Customer;

class AfterCallSmsTemplate
{
    public const VARIABLES = [
        ...WelcomeSmsService::VARIABLES,
        'call_number', 'extension', 'call_date', 'call_time',
        'call_duration', 'call_type', 'call_status',
    ];

    public function render(string $template, CdrRecord $call, ?Customer $customer = null): string
    {
        // Work from raw call endpoints: normalized_number includes an outbound dialing prefix.
        $number = $call->normalized_number;
        if ($call->call_type === 'inbound') {
            $prefix = (string) config('services.asterisk.outbound_prefix', '9');
            if ($prefix !== '' && str_starts_with($number, $prefix)) {
                $number = substr($number, strlen($prefix));
            }
        } elseif (preg_match('/^909\d{9}$/', $number)) {
            $number = substr($number, 1);
        }
        $date = $call->calldate?->copy()->timezone('Asia/Tehran');
        $message = trim(strtr($template, [
            '{name}' => $customer?->full_name ?: 'مشتری',
            '{first_name}' => (string) ($customer?->first_name ?? ''),
            '{last_name}' => (string) ($customer?->last_name ?? ''),
            '{mobile}' => (string) ($customer?->mobile ?? ''),
            '{phone}' => (string) ($customer?->phone ?? ''),
            '{company}' => (string) ($customer?->company ?? ''),
            '{call_number}' => $number,
            '{extension}' => (string) $call->extension,
            '{call_date}' => $date?->format('Y/m/d') ?? '',
            '{call_time}' => $date?->format('H:i') ?? '',
            '{call_duration}' => (string) max(0, (int) $call->billsec),
            '{call_type}' => match ($call->call_type) {
                'inbound' => 'ورودی', 'outbound' => 'خروجی', default => 'نامشخص',
            },
            '{call_status}' => (string) $call->disposition_fa,
        ]));

        return $message;
    }
}

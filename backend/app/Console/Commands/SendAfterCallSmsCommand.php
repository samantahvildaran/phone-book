<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;

/** Kept for backwards-compatible deployments; final-case SMS is sent by the case finalization flow. */
class SendAfterCallSmsCommand extends Command
{
    protected $signature = 'sms:after-call';
    protected $description = 'Deprecated: final-case SMS is dispatched during case finalization';

    public function handle(): int
    {
        $this->info('این فرمان منسوخ شده است؛ پیامک پس از ثبت نهایی پرونده در همان لحظه ارسال می‌شود.');
        return self::SUCCESS;
    }
}

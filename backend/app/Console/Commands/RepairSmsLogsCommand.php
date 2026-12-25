<?php
namespace App\Console\Commands;

use App\Models\SmsLog;
use App\Models\SmsCampaign;
use App\Services\SmsHubService;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class RepairSmsLogsCommand extends Command
{
    protected $signature = 'sms:repair-errors {--apply : Persist corrections}';
    protected $description = 'Correct historical 1b1 error codes recorded as successful IDs';

    public function handle(): int
    {
        $count = 0;
        SmsLog::query()->where('provider', '1b1')->where('status', 'sent')->whereNotNull('provider_message_id')->chunkById(500, function ($logs) use (&$count) {
            foreach ($logs as $log) {
                $code = (string) $log->provider_message_id;
                if (!preg_match('/^(?:-\d+|0+)$/D', $code)) continue;
                $count++;
                if (!$this->option('apply')) continue;
                DB::transaction(function () use ($log, $code) {
                    $changed = SmsLog::query()->whereKey($log->id)->where('status', 'sent')->where('provider_message_id', $code)->update([
                        'status' => 'failed', 'provider_message_id' => null,
                        'provider_error_code' => $code, 'provider_error' => SmsHubService::sendError($code),
                    ]);
                    if ($changed && $log->campaign_id) {
                        $campaign = SmsCampaign::query()->whereKey($log->campaign_id)->lockForUpdate()->first();
                        if ($campaign) {
                            $query = SmsLog::query()->where('campaign_id', $campaign->id);
                            $sent = (clone $query)->where('status', 'sent')->count();
                            $failed = (clone $query)->where('status', 'failed')->count();
                            $campaign->update(['sent_count' => $sent, 'failed_count' => $failed, 'status' => (clone $query)->where('status', 'pending')->exists() ? 'pending' : ($sent ? 'sent' : 'failed')]);
                        }
                    }
                });
            }
        });
        $this->info(($this->option('apply') ? 'Processed: ' : 'Dry run, matching records: ') . $count);
        return self::SUCCESS;
    }
}

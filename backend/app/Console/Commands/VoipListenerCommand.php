<?php

namespace App\Console\Commands;

use App\Services\AsteriskService;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Throwable;

class VoipListenerCommand extends Command
{
  protected $signature = 'voip:listen';
  protected $description = 'Listen to Asterisk AMI events for incoming calls (runs forever)';

  public function handle(AsteriskService $asterisk): int
  {
    $this->info('Starting Asterisk AMI listener...');
    Log::info('VoipListener started');

    while (true) {
      try {
        $lastHeartbeat = 0;
        $asterisk->listenForIncomingCalls(function (array $call) {
          $call['unique_id'] = ($call['unique_id'] ?? null) ?: (string) Str::uuid();
          $key = 'voip-incoming:' . $call['unique_id'];

          Cache::lock('voip-incoming:lock', 5)->block(2, function () use ($call, $key) {
            if (Cache::has($key)) {
              return;
            }
            $calls = Cache::get('voip-incoming:all', []);
            $calls[] = [...$call, 'received_at' => time()];
            $calls = array_values(array_filter($calls, fn ($item) => ($item['received_at'] ?? 0) >= time() - 60));
            Cache::put('voip-incoming:all', array_slice($calls, -100), now()->addMinutes(2));
            Cache::put($key, true, now()->addMinutes(5));
            $this->info("Incoming: {$call['number']}");
          });
        }, function () use (&$lastHeartbeat) {
          if (time() - $lastHeartbeat >= 5) {
            Cache::put('voip-incoming:heartbeat', true, now()->addSeconds(20));
            $lastHeartbeat = time();
          }
        });
        Cache::forget('voip-incoming:heartbeat');
        sleep(1);
      } catch (Throwable $e) {
        Cache::forget('voip-incoming:heartbeat');
        $this->error("AMI error: {$e->getMessage()}");
        Log::warning('AMI connection lost', ['error' => $e->getMessage()]);
        sleep(3);
      }
    }

    return self::SUCCESS;
  }
}

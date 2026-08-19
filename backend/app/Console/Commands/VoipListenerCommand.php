<?php

namespace App\Console\Commands;

use App\Services\AsteriskService;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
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
        $asterisk->listenForIncomingCalls(function (array $call) {
          $key = 'voip-incoming:' . ($call['unique_id'] ?: $call['number']);

          if (!Cache::has($key)) {
            Cache::put($key, $call, now()->addSeconds(30));
            $calls = Cache::get('voip-incoming:all', []);
            $calls[] = $call;
            Cache::put('voip-incoming:all', array_slice($calls, -10), now()->addSeconds(30));
            $this->info("📞 Incoming: {$call['number']}");
            Log::info('Incoming call detected', $call);
          }
        });
      } catch (Throwable $e) {
        $this->error("AMI error: {$e->getMessage()}");
        Log::warning('AMI connection lost', ['error' => $e->getMessage()]);
        sleep(3);
      }
    }

    return self::SUCCESS;
  }
}

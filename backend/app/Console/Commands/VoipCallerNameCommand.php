<?php

namespace App\Console\Commands;

use App\Services\AsteriskService;
use Illuminate\Console\Command;

class VoipCallerNameCommand extends Command
{
    protected $signature = 'voip:caller-name {number}';
    protected $description = 'Resolve a stored caller name for a trusted local PBX integration';

    public function handle(AsteriskService $asterisk): int
    {
        $customer = $asterisk->findCustomer((string) $this->argument('number'));
        $name = $customer?->full_name ?? '';
        $name = trim(preg_replace('/[\p{Cc}\p{Cf}]/u', '', $name) ?? '');
        $this->output->writeln($name, \Symfony\Component\Console\Output\OutputInterface::OUTPUT_RAW);

        return self::SUCCESS;
    }
}

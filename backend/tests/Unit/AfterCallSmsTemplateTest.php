<?php

namespace Tests\Unit;

use App\Models\CdrRecord;
use App\Models\Customer;
use App\Services\AfterCallSmsTemplate;
use Tests\TestCase;

class AfterCallSmsTemplateTest extends TestCase
{
    public function test_it_renders_local_preview_without_appending_a_direct_sms_opt_out(): void
    {
        config(['services.asterisk.outbound_prefix' => '9']);
        $call = new CdrRecord([
            'src' => '09123456789', 'dst' => '210', 'dcontext' => 'from-trunk',
            'calldate' => '2026-10-16 11:00:00', 'billsec' => 125, 'disposition' => 'ANSWERED',
        ]);
        $customer = new Customer(['first_name' => 'علی', 'last_name' => 'رضایی']);
        $preview = (new AfterCallSmsTemplate())->render('{name}|{call_number}|{extension}|{call_duration}', $call, $customer);
        $this->assertSame('علی رضایی|09123456789|210|125', $preview);
    }

    public function test_empty_template_yields_no_preview(): void
    {
        $call = new CdrRecord(['src' => '09123456789', 'dst' => '210', 'dcontext' => 'from-trunk']);
        $this->assertSame('', (new AfterCallSmsTemplate())->render('  ', $call));
    }
}

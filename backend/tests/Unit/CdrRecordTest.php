<?php

namespace Tests\Unit;

use App\Models\CdrRecord;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

class CdrRecordTest extends TestCase
{
    #[Test]
    public function it_identifies_an_outbound_call_and_returns_its_destination(): void
    {
        $record = new CdrRecord([
            'src' => '210',
            'dst' => '909121234567',
            'dcontext' => 'from-internal',
        ]);

        $this->assertSame('outbound', $record->call_type);
        $this->assertSame('909121234567', $record->normalized_number);
        $this->assertSame('210', $record->extension);
    }

    #[Test]
    public function it_uses_context_and_dial_data_for_a_rewritten_outbound_leg(): void
    {
        $record = new CdrRecord([
            'src' => '09110000000',
            'dst' => '300',
            'dcontext' => 'from-internal',
            'lastdata' => 'SIP/GS1/909121234567,30,Ttr',
        ]);

        $this->assertSame('outbound', $record->call_type);
        $this->assertSame('909121234567', $record->normalized_number);
    }

    #[Test]
    public function it_identifies_an_inbound_call_and_returns_the_caller(): void
    {
        $record = new CdrRecord([
            'src' => '09121234567',
            'dst' => '300',
            'dcontext' => 'from-trunk',
        ]);

        $this->assertSame('inbound', $record->call_type);
        $this->assertSame('909121234567', $record->normalized_number);
        $this->assertSame('300', $record->extension);
    }

    #[Test]
    public function it_adds_a_dial_prefix_when_the_incoming_number_itself_starts_with_nine(): void
    {
        $record = new CdrRecord([
            'src' => '902112345678',
            'dst' => '300',
            'dcontext' => 'from-trunk',
        ]);

        $this->assertSame('9902112345678', $record->normalized_number);
    }
}

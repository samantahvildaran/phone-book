<?php

namespace Tests\Unit;

use App\Services\AsteriskService;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

class AsteriskServiceTest extends TestCase
{
    #[Test]
    public function it_normalizes_iranian_phone_variants(): void
    {
        $service = new AsteriskService;

        $this->assertSame('09121234567', $service->normalizePhone('+989121234567'));
        $this->assertSame('09121234567', $service->normalizePhone('00989121234567'));
        $this->assertSame('09121234567', $service->normalizePhone('989121234567'));
        $this->assertSame('09121234567', $service->normalizePhone('0912 123 4567'));
    }

    #[Test]
    public function it_rejects_empty_destination_and_extension_for_originate(): void
    {
        $service = new AsteriskService;

        $this->expectExceptionMessage('شماره مقصد یا مبدأ معتبر نیست.');
        $service->originate('', '');
    }

    #[Test]
    public function it_adds_the_dial_prefix_to_every_incoming_external_number(): void
    {
        $service = new AsteriskService;

        $this->assertSame('909121234567', $service->normalizeIncomingPhone('09121234567'));
        $this->assertSame('902112345678', $service->normalizeIncomingPhone('02112345678'));
        $this->assertSame('909121234567', $service->normalizeIncomingPhone('909121234567'));
        $this->assertSame('991095805', $service->normalizeIncomingPhone('91095805'));
    }
    #[Test]
    public function outside_line_prefix_is_added_once_for_external_numbers(): void
    {
        config(['services.asterisk.outbound_prefix' => '9']);
        $service = new AsteriskService;

        foreach ([
            '09123456789' => '909123456789',
            '909123456789' => '909123456789',
            '9909123456789' => '909123456789',
            '+989123456789' => '909123456789',
            '9123456789' => '909123456789',
            '02112345678' => '902112345678',
            '902112345678' => '902112345678',
            '91095805' => '991095805',
            '991095805' => '991095805',
            '210' => '210',
        ] as $input => $expected) {
            $this->assertSame($expected, $service->prepareOutboundNumber((string) $input));
        }

        $this->assertSame('991095805', $service->normalizeIncomingPhone('91095805'));
        $this->assertSame('991095805', $service->normalizeIncomingPhone('991095805'));
    }

    #[Test]
    public function inbound_trunk_accepts_hospital_did_and_rejects_outbound_context(): void
    {
        config(['services.asterisk.incoming_extension' => '300', 'services.asterisk.incoming_channel_prefix' => 'SIP/gs2', 'services.asterisk.context' => 'from-internal']);
        $method = new \ReflectionMethod(AsteriskService::class, 'isIncomingEvent');
        $service = new AsteriskService();
        $event = ['Event' => 'Newchannel', 'CallerIDNum' => '09123456789', 'Exten' => '02112345678', 'Channel' => 'PJSIP/gs2-00000001', 'Context' => 'from-trunk'];
        $this->assertTrue($method->invoke($service, $event));
        $this->assertFalse($method->invoke($service, [...$event, 'Context' => 'from-internal']));
        $this->assertFalse($method->invoke($service, [...$event, 'Event' => 'Newstate', 'ChannelStateDesc' => 'Up']));
    }
}

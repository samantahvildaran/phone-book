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
        $this->assertSame('9909121234567', $service->normalizeIncomingPhone('909121234567'));
        $this->assertSame('991095805', $service->normalizeIncomingPhone('91095805'));
    }
}

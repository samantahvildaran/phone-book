<?php

namespace Tests\Feature;

use App\Models\User;
use App\Services\AsteriskService;
use Laravel\Sanctum\Sanctum;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

class VoipApiTest extends TestCase
{
    #[Test]
    public function voip_endpoints_require_authentication(): void
    {
        $this->getJson('/api/voip/incoming')->assertUnauthorized();
        $this->getJson('/api/voip/lookup?number=09120000000')->assertUnauthorized();
        $this->postJson('/api/voip/call', [
            'to' => '09120000000',
            'from' => '300',
        ])->assertUnauthorized();
    }

    #[Test]
    public function call_endpoint_validates_payload(): void
    {
        Sanctum::actingAs(new User([
            'id' => 1,
            'name' => 'Tester',
            'username' => 'tester',
        ]));

        $this->postJson('/api/voip/call', [
            'to' => 'abc',
            'from' => 'ext',
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['to', 'from']);
    }

    #[Test]
    public function lookup_endpoint_returns_normalized_number(): void
    {
        Sanctum::actingAs(new User([
            'id' => 1,
            'name' => 'Tester',
            'username' => 'tester',
        ]));

        $this->mock(AsteriskService::class, function ($mock) {
            $mock->shouldReceive('normalizePhone')
                ->once()
                ->with('+989120000000')
                ->andReturn('09120000000');

            $mock->shouldReceive('findCustomer')
                ->once()
                ->with('09120000000')
                ->andReturn(null);
        });

        $this->getJson('/api/voip/lookup?number=%2B989120000000')
            ->assertOk()
            ->assertJsonPath('data.number', '09120000000')
            ->assertJsonPath('data.customer', null);
    }
}

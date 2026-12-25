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
    #[Test]
    public function cached_incoming_call_is_available_to_multiple_operators(): void
    {
        Sanctum::actingAs(new User(['id' => 1, 'name' => 'Tester', 'username' => 'tester']));
        \Illuminate\Support\Facades\Cache::put('voip-incoming:heartbeat', true, 30);
        \Illuminate\Support\Facades\Cache::put('voip-incoming:all', [[
            'number' => '909123456789', 'unique_id' => 'call-1', 'status' => 'ringing', 'received_at' => time(),
        ]], 60);
        $this->mock(AsteriskService::class, function ($mock) {
            $mock->shouldReceive('findCustomer')->twice()->with('909123456789')->andReturn(null);
            $mock->shouldNotReceive('pollIncomingCall');
        });
        $this->getJson('/api/voip/incoming')->assertOk()->assertJsonPath('data.unique_id', 'call-1');
        $this->getJson('/api/voip/incoming')->assertOk()->assertJsonPath('data.unique_id', 'call-1');
        $this->getJson('/api/voip/incoming?after=call-1')->assertOk()->assertJsonPath('data', null);
    }
}

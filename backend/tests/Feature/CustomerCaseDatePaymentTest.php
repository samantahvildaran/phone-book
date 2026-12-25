<?php

namespace Tests\Feature;

use App\Models\Customer;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class CustomerCaseDatePaymentTest extends TestCase
{
    use RefreshDatabase;

    public function test_draft_date_and_payment_are_persisted_and_returned(): void
    {
        $user = User::query()->create([
            'name' => 'Administrator', 'username' => 'admin', 'mobile' => '09120000000',
            'password' => 'test-password', 'is_admin' => true,
        ]);
        Sanctum::actingAs($user);
        $customer = Customer::query()->create([
            'first_name' => 'Test', 'gender' => 'male', 'mobile' => '09120000001',
        ]);
        $data = ['customer_id' => $customer->id, 'status' => 'draft', 'mission_date' => '2026-12-16', 'payment_method' => 'bank_transfer'];
        $response = $this->postJson('/api/cases', $data)->assertCreated()
            ->assertJsonPath('data.mission_date', '2026-12-16')
            ->assertJsonPath('data.payment_method', 'bank_transfer');
        $id = $response->json('data.id');
        $this->getJson('/api/cases/' . $id)->assertOk()->assertJsonPath('data.mission_date', '2026-12-16');
        $this->putJson('/api/cases/' . $id, ['customer_id' => $customer->id, 'payment_method' => 'debt'])
            ->assertOk()->assertJsonPath('data.mission_date', '2026-12-16')->assertJsonPath('data.payment_method', 'debt');
        $this->getJson('/api/cases?payment_method=debt')->assertOk()->assertJsonPath('data.0.id', $id);
        $this->assertDatabaseHas('customer_cases', ['id' => $id, 'payment_method' => 'debt']);
    }
}

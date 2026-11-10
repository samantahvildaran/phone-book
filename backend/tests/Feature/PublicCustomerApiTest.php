<?php

namespace Tests\Feature;

use App\Models\Customer;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PublicCustomerApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_public_customer_endpoint_returns_paged_contact_fields_without_authentication(): void
    {
        Customer::query()->create([
            'first_name' => 'علی',
            'last_name' => 'رضایی',
            'mobile' => '09123456789',
            'phone' => '02112345678',
            'address' => 'آدرس اول',
        ]);
        Customer::query()->create([
            'first_name' => 'سارا',
            'last_name' => 'محمدی',
            'mobile' => '09123456780',
            'phone' => null,
            'address' => 'آدرس دوم',
        ]);

        $response = $this->getJson('/api/public/customers?per_page=1&page=2');

        $response
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('meta.current_page', 2)
            ->assertJsonPath('meta.per_page', 1)
            ->assertJsonPath('meta.total', 2)
            ->assertJsonPath('data.0.first_name', 'سارا')
            ->assertJsonPath('data.0.last_name', 'محمدی')
            ->assertJsonPath('data.0.mobile', '09123456780')
            ->assertJsonPath('data.0.address', 'آدرس دوم')
            ->assertJsonMissingPath('data.0.email');
    }
}

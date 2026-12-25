<?php

namespace Tests\Feature;

use App\Models\Customer;
use App\Models\Personnel;
use App\Models\Service;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class CatalogSearchTest extends TestCase
{
    use RefreshDatabase;

    public function test_customer_search_is_global_and_public_fields_remain_limited(): void
    {
        $target = Customer::create(['first_name' => 'علي', 'last_name' => 'کریمی', 'mobile' => '909123456789', 'email' => 'private-target@example.com']);
        for ($i = 0; $i < 55; $i++) {
            Customer::create(['first_name' => 'مشتری', 'last_name' => (string) $i, 'mobile' => '09' . str_pad((string) $i, 9, '0', STR_PAD_LEFT)]);
        }
        Sanctum::actingAs(User::factory()->create(['username' => 'admin', 'is_admin' => true]));
        $this->getJson('/api/customers')->assertOk()->assertJsonCount(50, 'data')->assertJsonPath('meta.total', 56);
        $this->getJson('/api/customers?search=' . urlencode('علی کریمی'))->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $target->id);
        $this->getJson('/api/customers?search=' . urlencode('۰۹۱۲۳۴۵۶۷۸۹'))->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $target->id);
        $this->getJson('/api/public/customers')->assertOk()->assertJsonCount(50, 'data')->assertJsonPath('meta.total', 56);
        $this->getJson('/api/public/customers?search=' . urlencode('علی کریمی'))->assertOk()->assertJsonPath('data.0.id', $target->id)->assertJsonMissingPath('data.0.email');
        $this->getJson('/api/public/customers?search=private-target')->assertOk()->assertJsonCount(0, 'data');
    }

    public function test_customer_lookup_excludes_unrelated_private_fields(): void
    {
        Sanctum::actingAs(User::factory()->create(['username' => 'admin', 'is_admin' => true]));
        $target = Customer::create(['first_name' => 'يوسف', 'last_name' => 'کریمی', 'mobile' => '09123456789']);
        Customer::create(['first_name' => 'فاطمه', 'last_name' => 'دهقان', 'mobile' => '09123456780', 'description' => 'یوسف']);
        for ($i = 0; $i < 55; $i++) {
            Customer::create(['first_name' => 'مشتری', 'mobile' => '09' . str_pad((string) $i, 9, '0', STR_PAD_LEFT)]);
        }
        $this->getJson('/api/customers?scope=lookup')->assertOk()->assertJsonCount(50, 'data');
        $this->getJson('/api/customers?scope=lookup&search=' . urlencode('یوسف'))->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $target->id);
        $this->getJson('/api/customers?scope=lookup&search=' . urlencode('۰۹۱۲۳۴۵۶۷۸۹'))->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $target->id);
        $this->getJson('/api/customers?scope=lookup&search=' . urlencode('ناموجود'))->assertOk()->assertJsonCount(0, 'data');
        $this->getJson('/api/customers?search=' . urlencode('یوسف'))->assertOk()->assertJsonCount(2, 'data');
    }

    public function test_services_and_personnel_search_before_pagination_and_fetch_selected_ids(): void
    {
        Sanctum::actingAs(User::factory()->create(['username' => 'admin', 'is_admin' => true]));
        $person = Personnel::create(['full_name' => 'کیان ویژه', 'phone' => '09123456789', 'position' => 'پزشک']);
        $service = Service::create(['name' => 'خدمت ويژه', 'is_active' => true, 'personnel_id' => $person->id]);
        for ($i = 0; $i < 55; $i++) {
            Personnel::create(['full_name' => 'پرسنل ' . $i, 'phone' => '09' . str_pad((string) $i, 9, '0', STR_PAD_LEFT), 'position' => 'کارمند']);
            Service::create(['name' => 'خدمت ' . $i, 'is_active' => false]);
        }
        $this->getJson('/api/services')->assertOk()->assertJsonCount(50, 'data')->assertJsonPath('meta.total', 56);
        $this->getJson('/api/services?search=' . urlencode('ویژه'))->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $service->id);
        $this->getJson('/api/services?active_only=1')->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $service->id);
        $this->getJson('/api/services?ids=' . $service->id)->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $service->id);
        $this->getJson('/api/personnel')->assertOk()->assertJsonCount(50, 'data')->assertJsonPath('meta.total', 56);
        $this->getJson('/api/personnel?search=' . urlencode('كيان'))->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $person->id);
        $this->getJson('/api/personnel?ids=' . $person->id)->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $person->id);
    }
}

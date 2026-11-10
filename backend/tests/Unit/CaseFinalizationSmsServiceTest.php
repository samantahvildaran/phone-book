<?php

namespace Tests\Unit;

use App\Models\Customer;
use App\Models\CustomerCase;
use App\Models\Personnel;
use App\Models\Service;
use App\Services\CaseFinalizationSmsService;
use Illuminate\Support\Collection;
use Tests\TestCase;

class CaseFinalizationSmsServiceTest extends TestCase
{
    public function test_sms_variables_use_one_personnel_from_selected_services(): void
    {
        $personnel = new Personnel([
            'full_name' => 'مریم احمدی',
            'phone' => '09121234567',
            'position' => 'پرستار',
        ]);
        $service = new Service(['name' => 'ویزیت']);
        $service->setRelation('personnel', $personnel);

        $case = new CustomerCase(['gender' => 'male']);
        $case->setRelation('customer', new Customer([
            'first_name' => 'علی',
            'last_name' => 'رضایی',
            'gender' => 'male',
        ]));
        $case->setRelation('services', new Collection([$service]));

        $variables = CaseFinalizationSmsService::variables($case, '09123456789');

        $this->assertSame('مریم احمدی', $variables['personnel_name']);
        $this->assertSame('09121234567', $variables['personnel_phone']);
        $this->assertSame('ویزیت', $variables['services']);
        $this->assertSame('آقای', $variables['gender']);
    }
}

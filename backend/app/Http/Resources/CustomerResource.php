<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CustomerResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,

            'first_name' => $this->first_name,
            'last_name' => $this->last_name,
            'gender' => $this->gender,
            'full_name' => $this->full_name,

            'mobile' => $this->mobile,
            'phone' => $this->phone,

            'email' => $this->email,
            'company' => $this->company,

            'acquaintance_type' => $this->acquaintance_type,
            'national_code' => $this->national_code,
            'postal_code' => $this->postal_code,
            'address' => $this->address,

            'birth_date' => $this->birth_date?->format('Y-m-d'),
            'first_purchase_date' => $this->first_purchase_date?->format('Y-m-d'),
            'first_service_date' => $this->first_service_date?->format('Y-m-d'),

            'customer_type' => $this->customer_type,

            /*
             * Legacy single-service fields.
             * These are intentionally kept temporarily for backward compatibility
             * with older frontend sections that may still read service_id/service.
             */
            'service_id' => $this->service_id,
            'service' => $this->whenLoaded('service', fn() => $this->service ? [
                'id' => $this->service->id,
                'name' => $this->service->name,
            ] : null),

            /*
             * Main multi-service relation.
             */
            'services' => $this->whenLoaded('services', function () {
                return $this->services->map(fn($service) => [
                    'id' => $service->id,
                    'name' => $service->name,
                    'is_active' => (bool) $service->is_active,
                ])->values();
            }),

            'description' => $this->description,

            'created_by' => $this->created_by,

            'creator' => $this->whenLoaded('creator', function () {
                return [
                    'id' => $this->creator?->id,
                    'name' => $this->creator?->name,
                    'username' => $this->creator?->username,
                ];
            }),

            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
        ];
    }
}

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
            'full_name' => $this->full_name,

            'mobile' => $this->mobile,
            'phone' => $this->phone,

            'email' => $this->email,
            'company' => $this->company,

            'acquaintance_type' => $this->acquaintance_type,
            'address' => $this->address,

            'birth_date' => $this->birth_date?->format('Y-m-d'),
            'first_purchase_date' => $this->first_purchase_date?->format('Y-m-d'),

            'customer_type' => $this->customer_type,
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
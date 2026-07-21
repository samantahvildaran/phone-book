<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ServiceRequestResource extends JsonResource
{
  /**
   * @return array<string, mixed>
   */
  public function toArray(Request $request): array
  {
    return [
      'id' => $this->id,

      'customer_id' => $this->customer_id,
      'service_id' => $this->service_id,
      'created_by' => $this->created_by,

      'caller_number' => $this->caller_number,
      'requested_at' => optional($this->requested_at)?->toDateTimeString(),
      'status' => $this->status,
      'description' => $this->description,

      'customer' => $this->whenLoaded('customer', function () {
        return [
          'id' => $this->customer?->id,
          'first_name' => $this->customer?->first_name,
          'last_name' => $this->customer?->last_name,
          'full_name' => trim(($this->customer?->first_name ?? '') . ' ' . ($this->customer?->last_name ?? '')),
          'mobile' => $this->customer?->mobile,
          'phone' => $this->customer?->phone,
        ];
      }),

      'service' => $this->whenLoaded('service', function () {
        return [
          'id' => $this->service?->id,
          'name' => $this->service?->name,
          'description' => $this->service?->description,
        ];
      }),

      'creator' => $this->whenLoaded('creator', function () {
        return [
          'id' => $this->creator?->id,
          'name' => $this->creator?->name,
          'username' => $this->creator?->username,
        ];
      }),

      'created_at' => optional($this->created_at)?->toDateTimeString(),
      'updated_at' => optional($this->updated_at)?->toDateTimeString(),
    ];
  }
}
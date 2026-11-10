<?php

namespace App\Http\Resources;

use App\Models\CustomerCase;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Collection;

class CustomerCaseResource extends JsonResource
{
  public function toArray(Request $request): array
  {
    $services = $this->resolvedServices();

    return [
      'id' => $this->id,
      'case_number' => $this->case_number,
      'status' => $this->status,
      'is_final' => $this->status === CustomerCase::STATUS_FINAL,
      'customer_id' => $this->customer_id,

      'customer' => $this->whenLoaded('customer', function () {
        return [
          'id' => $this->customer->id,
          'first_name' => $this->customer->first_name,
          'last_name' => $this->customer->last_name,
          'full_name' => $this->customer->full_name,
          'mobile' => $this->customer->mobile,
          'phone' => $this->customer->phone,
          'national_code' => $this->customer->national_code,
          'postal_code' => $this->customer->postal_code,
          'address' => $this->customer->address,
          'company' => $this->customer->company,
          'services' => $this->customer->relationLoaded('services')
            ? $this->customer->services->map(fn($service) => [
              'id' => $service->id,
              'name' => $service->name,
              'is_active' => (bool) $service->is_active,
            ])->values()
            : [],
        ];
      }),

      'service_ids' => $services->pluck('id')->map(fn($id) => (int) $id)->values(),
      'services' => $services->values(),

      'case_date' => $this->case_date?->format('Y-m-d'),
      'admission_type' => $this->admission_type,
      'mission_date' => $this->mission_date?->format('Y-m-d'),
      'contact_time' => $this->contact_time ? substr((string) $this->contact_time, 0, 5) : null,
      'action_time' => $this->action_time ? substr((string) $this->action_time, 0, 5) : null,
      'subscription_code' => $this->subscription_code,
      'caller_name' => $this->caller_name,
      'mission_type' => $this->mission_type,
      'shift' => $this->shift,
      'admission_responsible' => $this->admission_responsible,

      'national_code' => $this->national_code,
      'postal_code' => $this->postal_code,
      'address' => $this->address,
      'gender' => $this->gender,
      'age' => $this->age,
      'medical_history' => $this->medical_history,

      'vehicle' => $this->vehicle,
      'start_km' => $this->start_km,
      'end_km' => $this->end_km,
      'driver_name' => $this->driver_name,
      'doctor_name' => $this->doctor_name,
      'nurse_name' => $this->nurse_name,

      'mission_report' => $this->mission_report,
      'equipment_materials' => $this->equipment_materials,

      'final_amount' => $this->final_amount,
      'remaining_amount' => $this->remaining_amount,
      'discount' => $this->discount,
      'received_amount' => $this->received_amount,
      'other_costs' => $this->other_costs,
      'receipt_type' => $this->receipt_type,
      'total_amount' => $this->total_amount,
      'payment_method' => $this->payment_method,

      'mission_end_time' => $this->mission_end_time ? substr((string) $this->mission_end_time, 0, 5) : null,
      'mission_end_date' => $this->mission_end_date?->format('Y-m-d'),
      'doctor_recommendations' => $this->doctor_recommendations,
      'receiver_after_mission' => $this->receiver_after_mission,

      'created_by' => $this->created_by,
      'creator' => $this->whenLoaded('creator', function () {
        return [
          'id' => $this->creator?->id,
          'name' => $this->creator?->name,
          'username' => $this->creator?->username,
        ];
      }),

      'finalized_by' => $this->finalized_by,
      'finalizedBy' => $this->whenLoaded('finalizedBy', function () {
        return [
          'id' => $this->finalizedBy?->id,
          'name' => $this->finalizedBy?->name,
          'username' => $this->finalizedBy?->username,
        ];
      }),
      'finalized_at' => $this->finalized_at?->toISOString(),

      'created_at' => $this->created_at?->toISOString(),
      'updated_at' => $this->updated_at?->toISOString(),
    ];
  }

  private function resolvedServices(): Collection
  {
    $snapshot = collect($this->services_snapshot ?? [])
      ->filter(fn($item) => is_array($item) && isset($item['id'], $item['name']))
      ->map(fn($item) => [
        'id' => (int) $item['id'],
        'name' => (string) $item['name'],
        'is_active' => array_key_exists('is_active', $item)
          ? (bool) $item['is_active']
          : null,
        'personnel_id' => $item['personnel_id'] ?? null,
        'personnel_name' => $item['personnel_name'] ?? null,
        'personnel_phone' => $item['personnel_phone'] ?? null,
      ]);

    if ($this->status === CustomerCase::STATUS_FINAL && $snapshot->isNotEmpty()) {
      return $snapshot;
    }

    if ($this->relationLoaded('services')) {
      $live = $this->services->map(fn($service) => [
        'id' => $service->id,
        'name' => $service->name,
        'is_active' => (bool) $service->is_active,
        'personnel_id' => $service->personnel_id,
        'personnel_name' => $service->personnel?->full_name,
        'personnel_phone' => $service->personnel?->phone,
      ]);

      if ($live->isNotEmpty()) {
        return $live;
      }
    }

    return $snapshot;
  }
}

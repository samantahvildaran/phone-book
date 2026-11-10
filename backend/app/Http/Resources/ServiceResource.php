<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ServiceResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,

            'name' => $this->name,
            'description' => $this->description,
            'personnel_id' => $this->personnel_id,
            'personnel' => $this->whenLoaded('personnel', function () {
                return $this->personnel ? [
                    'id' => $this->personnel->id,
                    'full_name' => $this->personnel->full_name,
                    'phone' => $this->personnel->phone,
                    'position' => $this->personnel->position,
                ] : null;
            }),
            'is_active' => (bool) $this->is_active,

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

<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\ResourceCollection;

class ServiceRequestCollection extends ResourceCollection
{
  /**
   * @return array<string, mixed>
   */
  public function toArray(Request $request): array
  {
    return [
      'success' => true,
      'message' => 'لیست درخواست‌های خدمات با موفقیت دریافت شد.',
      'data' => ServiceRequestResource::collection($this->collection),
      'meta' => [
        'currentPage' => $this->currentPage(),
        'lastPage' => $this->lastPage(),
        'perPage' => $this->perPage(),
        'total' => $this->total(),
      ],
    ];
  }
}
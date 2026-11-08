<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class ServiceRequest extends Model
{
  use HasFactory;

  protected $fillable = [
    'customer_id',
    'service_id',
    'caller_number',
    'incoming_call_id',
    'requested_at',
    'status',
    'description',
    'created_by',
  ];

  protected function casts(): array
  {
    return [
      'requested_at' => 'datetime',
    ];
  }

  public function customer()
  {
    return $this->belongsTo(Customer::class);
  }

  public function service()
  {
    return $this->belongsTo(Service::class);
  }

  public function creator()
  {
    return $this->belongsTo(User::class, 'created_by');
  }
}
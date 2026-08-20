<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class CustomerCase extends Model
{
  use HasFactory;

  public const STATUS_DRAFT = 'draft';
  public const STATUS_FINAL = 'final';

  protected $fillable = [
    'customer_id',
    'status',
    'case_number',
    'services_snapshot',
    'case_date',
    'admission_type',
    'mission_date',
    'contact_time',
    'action_time',
    'subscription_code',
    'caller_name',
    'mission_type',
    'shift',
    'admission_responsible',
    'national_code',
    'postal_code',
    'address',
    'gender',
    'age',
    'medical_history',
    'vehicle',
    'start_km',
    'end_km',
    'driver_name',
    'doctor_name',
    'nurse_name',
    'mission_report',
    'equipment_materials',
    'final_amount',
    'remaining_amount',
    'discount',
    'received_amount',
    'other_costs',
    'receipt_type',
    'total_amount',
    'payment_method',
    'mission_end_time',
    'mission_end_date',
    'doctor_recommendations',
    'receiver_after_mission',
    'created_by',
    'finalized_by',
    'finalized_at',
  ];

  protected function casts(): array
  {
    return [
      'services_snapshot' => 'array',
      'case_date' => 'date',
      'mission_date' => 'date',
      'mission_end_date' => 'date',
      'finalized_at' => 'datetime',
      'age' => 'integer',
      'start_km' => 'decimal:1',
      'end_km' => 'decimal:1',
      'final_amount' => 'decimal:2',
      'remaining_amount' => 'decimal:2',
      'discount' => 'decimal:2',
      'received_amount' => 'decimal:2',
      'other_costs' => 'decimal:2',
      'total_amount' => 'decimal:2',
    ];
  }

  public function isFinal(): bool
  {
    return $this->status === self::STATUS_FINAL;
  }

  public function customer()
  {
    return $this->belongsTo(Customer::class);
  }

  public function services()
  {
    return $this->belongsToMany(Service::class, 'customer_case_service')
      ->withTimestamps();
  }

  public function creator()
  {
    return $this->belongsTo(User::class, 'created_by');
  }

  public function finalizedBy()
  {
    return $this->belongsTo(User::class, 'finalized_by');
  }
}

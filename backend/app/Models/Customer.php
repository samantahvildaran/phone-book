<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Customer extends Model
{
  use HasFactory;

  protected $fillable = [
    'first_name',
    'last_name',
    'gender',
    'mobile',
    'phone',
    'email',
    'company',
    'acquaintance_type',
    'national_code',
    'postal_code',
    'address',
    'birth_date',
    'first_purchase_date',
    'first_service_date',
    'customer_type',
    'service_id', // legacy compatibility; primary source is customer_service pivot
    'description',
    'created_by',
  ];

  protected function casts(): array
  {
    return [
      'birth_date' => 'date',
      'first_purchase_date' => 'date',
      'first_service_date' => 'date',
    ];
  }

  public function getFullNameAttribute(): string
  {
    return trim(($this->first_name ?? '') . ' ' . ($this->last_name ?? ''));
  }

  public function creator()
  {
    return $this->belongsTo(User::class, 'created_by');
  }

  public function service()
  {
    return $this->belongsTo(Service::class);
  }

  public function services()
  {
    return $this->belongsToMany(Service::class, 'customer_service')
      ->withTimestamps();
  }

  public function cases()
  {
    return $this->hasMany(CustomerCase::class, 'customer_id');
  }

  public function purchases()
  {
    return $this->hasMany(CustomerPurchase::class, 'customer_id');
  }

  public function serviceRequests()
  {
    return $this->hasMany(ServiceRequest::class, 'customer_id');
  }

  public function smsLogs()
  {
    return $this->hasMany(SmsLog::class, 'customer_id');
  }
}

<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Service extends Model
{
  use HasFactory;

  protected $fillable = [
    'name',
    'description',
    'is_active',
    'created_by',
  ];

  protected function casts(): array
  {
    return [
      'is_active' => 'boolean',
    ];
  }

  public function creator()
  {
    return $this->belongsTo(User::class, 'created_by');
  }

  public function customers()
  {
    return $this->belongsToMany(Customer::class, 'customer_service')
      ->withTimestamps();
  }

  public function serviceRequests()
  {
    return $this->hasMany(ServiceRequest::class);
  }
}
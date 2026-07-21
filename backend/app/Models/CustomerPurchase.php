<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class CustomerPurchase extends Model
{
  use HasFactory;

  protected $fillable = [
    'customer_id',
    'title',
    'amount',
    'purchase_date',
    'description',
    'created_by',
  ];

  protected function casts(): array
  {
    return [
      'amount' => 'decimal:2',
      'purchase_date' => 'date',
    ];
  }

  public function customer()
  {
    return $this->belongsTo(Customer::class);
  }

  public function creator()
  {
    return $this->belongsTo(User::class, 'created_by');
  }
}
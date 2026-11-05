<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class SmsLog extends Model
{
  use HasFactory;

  protected $fillable = [
    'customer_id',
    'campaign_id',
    'mobile',
    'message',
    'sms_type',
    'status',
    'provider',
    'provider_message_id',
    'provider_error_code',
    'provider_error',
    'event_key',
    'sent_by',
    'sent_at',
  ];

  protected function casts(): array
  {
    return [
      'sent_at' => 'datetime',
    ];
  }

  public function customer()
  {
    return $this->belongsTo(Customer::class);
  }

  public function sender()
  {
    return $this->belongsTo(User::class, 'sent_by');
  }

  public function campaign()
  {
    return $this->belongsTo(SmsCampaign::class, 'campaign_id');
  }
}
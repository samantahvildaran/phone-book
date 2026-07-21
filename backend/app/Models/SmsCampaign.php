<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class SmsCampaign extends Model
{
  use HasFactory;

  protected $fillable = [
    'target_group',
    'message',
    'status',
    'total_recipients',
    'sent_count',
    'failed_count',
    'sent_by',
    'sent_at',
  ];

  protected function casts(): array
  {
    return [
      'sent_at' => 'datetime',
    ];
  }

  public function sender()
  {
    return $this->belongsTo(User::class, 'sent_by');
  }

  public function smsLogs()
  {
    return $this->hasMany(SmsLog::class, 'campaign_id');
  }
}
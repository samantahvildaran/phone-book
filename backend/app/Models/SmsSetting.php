<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class SmsSetting extends Model
{
  use HasFactory;

  protected $fillable = [
    'welcome_sms_enabled',
    'after_call_sms_enabled',
    'pattern_code',
    'updated_by',
  ];

  protected function casts(): array
  {
    return [
      'welcome_sms_enabled' => 'boolean',
      'after_call_sms_enabled' => 'boolean',
    ];
  }

  public function updater()
  {
    return $this->belongsTo(User::class, 'updated_by');
  }
}
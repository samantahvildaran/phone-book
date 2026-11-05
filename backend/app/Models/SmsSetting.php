<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Crypt;
use Throwable;

class SmsSetting extends Model
{
  use HasFactory;

  protected $fillable = [
    'welcome_sms_enabled',
    'welcome_sms_template',
    'direct_welcome_sms_template',
    'after_call_sms_enabled',
    'after_call_sms_template',
    'direct_after_call_sms_template',
    'pattern_code',
    'sms_enabled', 'sms_mode', 'api_username', 'api_password',
    'welcome_pattern_code', 'welcome_pattern_variables',
    'after_call_pattern_code', 'after_call_pattern_variables',
    'manual_pattern_code', 'manual_pattern_variables',
    'campaign_pattern_code', 'campaign_pattern_variables',
    'api_base_url','api_token','source_address_mode','source_address',
    'public_source_address','dedicated_source_address','api_timeout',
    'updated_by',
  ];

  protected function casts(): array
  {
    return [
      'sms_enabled' => 'boolean',
      'welcome_sms_enabled' => 'boolean',
      'after_call_sms_enabled' => 'boolean',
    ];
  }

  public function getApiTokenAttribute($value): ?string
  {
    return $this->decryptLegacySecret($value);
  }

  public function setApiTokenAttribute($value): void
  {
    $this->attributes['api_token'] = filled($value) ? Crypt::encryptString((string) $value) : null;
  }

  public function getApiPasswordAttribute($value): ?string
  {
    return $this->decryptLegacySecret($value);
  }

  public function setApiPasswordAttribute($value): void
  {
    $this->attributes['api_password'] = filled($value) ? Crypt::encryptString((string) $value) : null;
  }

  private function decryptLegacySecret($value): ?string
  {
    if ($value === null || $value === '') return null;
    try {
      return Crypt::decryptString((string) $value);
    } catch (Throwable) {
      // Values saved before encrypted accessors were introduced remain valid.
      return (string) $value;
    }
  }

  public function updater()
  {
    return $this->belongsTo(User::class, 'updated_by');
  }
}

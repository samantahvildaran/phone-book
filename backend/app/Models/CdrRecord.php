<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;

class CdrRecord extends Model
{
  protected $connection = 'issabel';
  protected $table = 'cdr';
  public $timestamps = false;

  protected $fillable = [
    'calldate',
    'clid',
    'src',
    'dst',
    'dcontext',
    'channel',
    'dstchannel',
    'lastapp',
    'lastdata',
    'duration',
    'billsec',
    'disposition',
    'amaflags',
    'accountcode',
    'uniqueid',
    'userfield',
    'recordingfile',
    'cnum',
    'cnam',
    'outbound_cnum',
    'outbound_cnam',
    'dst_cnam',
    'did',
    'flag',
  ];

  protected function casts(): array
  {
    return [
      'calldate' => 'datetime',
      'duration' => 'integer',
      'billsec' => 'integer',
      'amaflags' => 'integer',
      'flag' => 'integer',
    ];
  }

  /**
   * تشخیص نوع تماس (ورودی یا خروجی)
   */
  public function getCallTypeAttribute(): string
  {
    $src = $this->digits($this->src);
    $dst = $this->digits($this->dst);
    $context = strtolower((string) $this->dcontext);

    // Issabel may rewrite src/dst on some CDR legs, so context has priority.
    if ($this->isOutboundContext($context) && $this->externalDestination() !== '') {
      return 'outbound';
    }

    if ($this->isInboundContext($context)) {
      return 'inbound';
    }

    if ($this->isInternal($src) && ! $this->isInternal($dst)) {
      return 'outbound';
    }

    if ($this->isInternal($dst) && ! $this->isInternal($src)) {
      return 'inbound';
    }

    return 'unknown';
  }

  /**
   * شماره نرمال‌سازی شده (شماره موبایل مشتری)
   */
  public function getNormalizedNumberAttribute(): string
  {
    $number = $this->call_type === 'outbound'
      ? $this->externalDestination()
      : $this->externalSource();

    $normalized = $this->normalizePhone($number);

    if ($this->call_type !== 'inbound') {
      return $normalized;
    }

    $prefix = (string) config('services.asterisk.outbound_prefix', '9');
    if ($normalized === '' || $prefix === '') {
      return $normalized;
    }

    return $prefix . $normalized;
  }

  /**
   * شماره داخلی
   */
  public function getExtensionAttribute(): string
  {
    $src = $this->digits($this->src);
    $dst = $this->digits($this->dst);

    if ($this->call_type === 'outbound') {
      return $this->isInternal($src) ? $src : ($this->isInternal($this->digits($this->cnum)) ? $this->digits($this->cnum) : '');
    }

    return $this->isInternal($dst) ? $dst : '';
  }

  /**
   * وضعیت فارسی تماس
   */
  public function getDispositionFaAttribute(): string
  {
    return match (strtoupper($this->disposition)) {
      'ANSWERED' => 'پاسخ داده شده',
      'NO ANSWER' => 'بی‌پاسخ',
      'BUSY' => 'اشغال',
      'FAILED' => 'ناموفق',
      'CONGESTION' => 'اختلال شبکه',
      default => (string) ($this->disposition ?? ''),
    };
  }

  /**
   * نرمال‌سازی شماره تلفن
   */
  private function normalizePhone(string $number): string
  {
    $number = preg_replace('/[^\d+]/u', '', $number) ?? '';

    if (str_starts_with($number, '+98')) {
      return '0' . substr($number, 3);
    }
    if (str_starts_with($number, '0098')) {
      return '0' . substr($number, 4);
    }
    if (str_starts_with($number, '98') && strlen($number) >= 12) {
      return '0' . substr($number, 2);
    }

    return ltrim($number, '+');
  }

  public function scopeOutbound(Builder $query): Builder
  {
    return $query->where(function (Builder $query) {
      $query->where('dcontext', 'like', '%from-internal%')
        ->orWhere('dcontext', 'like', '%outbound%')
        ->orWhere(function (Builder $query) {
          $query->whereRaw('src REGEXP "^[0-9]{1,4}$"')
            ->whereRaw('dst NOT REGEXP "^[0-9]{1,4}$"');
        });
    });
  }

  public function scopeInbound(Builder $query): Builder
  {
    return $query->where(function (Builder $query) {
      $query->where('dcontext', 'like', '%from-trunk%')
        ->orWhere('dcontext', 'like', '%from-pstn%')
        ->orWhere('dcontext', 'like', '%ext-did%')
        ->orWhere(function (Builder $query) {
          $query->whereRaw('dst REGEXP "^[0-9]{1,4}$"')
            ->whereRaw('src NOT REGEXP "^[0-9]{1,4}$"')
            ->where(function (Builder $query) {
              $query->whereNull('dcontext')
                ->orWhere(function (Builder $query) {
                  $query->where('dcontext', 'not like', '%from-internal%')
                    ->where('dcontext', 'not like', '%outbound%');
                });
            });
        });
    });
  }

  private function externalDestination(): string
  {
    $dst = $this->digits($this->dst);
    if ($dst !== '' && ! $this->isInternal($dst)) {
      return $dst;
    }

    // Dial data is a reliable fallback for rewritten/multi-leg CDR records.
    if (preg_match('#(?:SIP|PJSIP|IAX2)/[^/,]+/([+\d]+)#i', (string) $this->lastdata, $matches)) {
      return $matches[1];
    }

    return '';
  }

  private function externalSource(): string
  {
    foreach ([$this->src, $this->cnum, $this->did] as $candidate) {
      $number = $this->digits($candidate);
      if ($number !== '' && ! $this->isInternal($number)) {
        return $number;
      }
    }

    return '';
  }

  private function digits(?string $value): string
  {
    return preg_replace('/\D/', '', (string) $value) ?? '';
  }

  private function isInternal(string $number): bool
  {
    return preg_match('/^\d{1,4}$/', $number) === 1;
  }

  private function isOutboundContext(string $context): bool
  {
    return str_contains($context, 'from-internal') || str_contains($context, 'outbound');
  }

  private function isInboundContext(string $context): bool
  {
    return str_contains($context, 'from-trunk') || str_contains($context, 'from-pstn') || str_contains($context, 'ext-did');
  }
}

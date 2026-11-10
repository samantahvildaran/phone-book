<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Permission extends Model
{
  use HasFactory;

  public const OPTIONS = [
    'dashboard' => 'داشبورد و گزارش تماس‌ها',
    'customers' => 'مشتریان، پرونده‌ها و تماس ورودی',
    'services' => 'مدیریت فهرست خدمات',
    'personnel' => 'مدیریت پرسنل',
    'service-requests' => 'مدیریت درخواست‌های خدمات',
    'sms' => 'ارسال پیامک به مشتری',
    'settings' => 'تنظیمات، گزارش‌ها و ارسال گروهی پیامک',
    'delete-final-case' => 'حذف پرونده نهایی',
  ];

  protected $fillable = [
    'name',
    'menus',
  ];

  protected function casts(): array
  {
    return [
      'menus' => 'array',
    ];
  }

  public function users()
  {
    return $this->hasMany(User::class);
  }
}

<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable;

    protected $fillable = [
        'name',
        'username',
        'mobile',
        'email',
        'password',
        'has_password',
        'is_admin',
        'permission_id',
        'notifications_count',
        'inbox_count',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'has_password' => 'boolean',
            'is_admin' => 'boolean',
        ];
    }

    public function isMainAdmin(): bool
    {
        return $this->is_admin && $this->username === 'admin';
    }

    public function hasAccess(string ...$permissions): bool
    {
        return $this->isMainAdmin()
            || array_intersect($permissions, $this->permission?->menus ?? []) !== [];
    }

    public function permission()
    {
        return $this->belongsTo(Permission::class);
    }

    public function customers()
    {
        return $this->hasMany(Customer::class, 'created_by');
    }

    public function services()
    {
        return $this->hasMany(Service::class, 'created_by');
    }

    public function serviceRequests()
    {
        return $this->hasMany(ServiceRequest::class, 'created_by');
    }

    public function customerPurchases()
    {
        return $this->hasMany(CustomerPurchase::class, 'created_by');
    }

    public function sentSmsLogs()
    {
        return $this->hasMany(SmsLog::class, 'sent_by');
    }
}
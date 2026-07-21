<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Permission extends Model
{
  use HasFactory;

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
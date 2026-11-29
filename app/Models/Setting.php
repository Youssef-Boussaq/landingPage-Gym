<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Cache;

class Setting extends Model
{
    protected $fillable = [
        'key',
        'value',
        'type',
    ];

    protected static function booted(): void
    {
        $clearCache = static fn () => Cache::forget('settings.appearance');
        static::saved($clearCache);
        static::deleted($clearCache);
    }
}

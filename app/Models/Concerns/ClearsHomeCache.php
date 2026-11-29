<?php

namespace App\Models\Concerns;

use Illuminate\Support\Facades\Cache;

trait ClearsHomeCache
{
    protected static function booted(): void
    {
        $clear = static fn () => Cache::forget('landing.home_payload');
        static::saved($clear);
        static::deleted($clear);
    }
}

<?php

namespace App\Services\Setting;

use App\Models\Setting;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Cache;

class SettingService
{
    public const APPEARANCE_CACHE_KEY = 'settings.appearance';

    /**
     * Get all settings as key => value.
     */
    public function all(): Collection
    {
        return Setting::query()
            ->pluck('value', 'key');
    }

    /**
     * Get one setting.
     */
    public function get(
        string $key,
        mixed $default = null
    ): mixed {
        return Setting::query()
            ->where('key', $key)
            ->value('value') ?? $default;
    }

    /**
     * Get appearance settings (cached with model-level invalidation).
     */
    public function appearance(): array
    {
        return Cache::remember(self::APPEARANCE_CACHE_KEY, now()->addHours(12), function () {
            $keys = [
                'appearance.primary',
                'appearance.primary_hover',
                'appearance.primary_dark',
                'appearance.primary_light',
            ];

            $values = Setting::query()
                ->whereIn('key', $keys)
                ->pluck('value', 'key');

            return [
                'primary'       => $values['appearance.primary'] ?? '#9de500',
                'primary_hover' => $values['appearance.primary_hover'] ?? '#8cd000',
                'primary_dark'  => $values['appearance.primary_dark'] ?? '#7ec000',
                'primary_light' => $values['appearance.primary_light'] ?? '#b8f526',
            ];
        });
    }
}
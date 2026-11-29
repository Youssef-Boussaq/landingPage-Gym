<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Storage;

class CategoryMedia extends Model
{
    use HasFactory;

    protected $fillable = [
        'category_id',
        'type',
        'path',
        'alt_text',
        'sort_order',
        'is_primary',
    ];

    protected $casts = [
        'sort_order' => 'integer',
        'is_primary' => 'boolean',
    ];

    protected $appends = [
        'url',
    ];

    /*
    |--------------------------------------------------------------------------
    | Category
    |--------------------------------------------------------------------------
    */

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    /*
    |--------------------------------------------------------------------------
    | URL
    |--------------------------------------------------------------------------
    */

    public function getUrlAttribute(): ?string
    {
        $path = ltrim((string) $this->path, '/');

        if ($path !== '' && (str_starts_with($path, 'http://') || str_starts_with($path, 'https://'))) {
            return $this->path;
        }

        if (str_starts_with($path, 'storage/')) {
            $path = substr($path, 8);
        }

        if ($this->type === 'video') {
            if ($path !== '' && Storage::disk('public')->exists($path)) {
                return Storage::disk('public')->url($path);
            }

            return null;
        }

        if (str_starts_with($path, 'images/')) {
            $webp = preg_replace('/\.(png|jpe?g)$/i', '.webp', $path);
            if ($webp && file_exists(public_path($webp))) {
                return asset($webp);
            }
            if (file_exists(public_path($path))) {
                return asset($path);
            }
        }

        if ($path !== '' && Storage::disk('public')->exists($path)) {
            return Storage::disk('public')->url($path);
        }

        return file_exists(public_path('images/placeholder.webp'))
            ? asset('images/placeholder.webp')
            : asset('images/placeholder.png');
    }

    protected static function booted(): void
    {
        $clearTreeCache = static fn () => \Illuminate\Support\Facades\Cache::forget('categories.nav_tree');
        static::saved($clearTreeCache);
        static::deleted(function (CategoryMedia $media) use ($clearTreeCache) {
            $clearTreeCache();
            if (!$media->path) {
                return;
            }

            $stillReferenced = static::query()
                ->where('path', $media->path)
                ->where('id', '!=', $media->id)
                ->exists();

            if ($stillReferenced) {
                return;
            }

            if (Storage::disk('public')->exists($media->path)) {
                Storage::disk('public')->delete($media->path);
            }
        });
    }
}
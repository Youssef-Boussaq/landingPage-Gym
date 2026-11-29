<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Storage;

class ProductImage extends Model
{
    use HasFactory;

    protected $fillable = [
        'product_id',
        'path',
        'alt_text',
        'sort_order',
        'is_primary',
    ];

    protected $appends = [
        'url',
    ];

    protected function casts(): array
    {
        return [
            'sort_order' => 'integer',
            'is_primary' => 'boolean',
        ];
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    public function getUrlAttribute(): string
    {
        $path = ltrim((string) $this->path, '/');

        if ($path !== '' && (str_starts_with($path, 'http://') || str_starts_with($path, 'https://'))) {
            return $this->path;
        }

        if (str_starts_with($path, 'storage/')) {
            $path = substr($path, 8);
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
        static::deleted(function (ProductImage $image) {
            Storage::disk('public')->delete($image->path);
        });
    }
}
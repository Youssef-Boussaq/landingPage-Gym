<?php

namespace App\Support;

use App\Models\Order;
use App\Models\OrderItem;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\URL;

final class DigitalDownloads
{
    public static function forOrder(Order $order): Collection
    {
        if (!$order->allowsDigitalDownloads() || Gate::denies('download', $order)) {
            return collect();
        }

        return $order->items()->whereNotNull('digital_deliverable_id')
            ->with(['digitalDeliverable', 'product.primaryImage'])
            ->get()->map(fn (OrderItem $item) => self::present($item, $order))->values();
    }

    public static function present(OrderItem $item, Order $order): array
    {
        $file = $item->digitalDeliverable;
        $available = $order->allowsDigitalDownloads() && $file && Storage::disk('digital')->exists($file->path);

        return [
            'id' => $item->id,
            'title' => $item->product?->title ?? $file?->original_name ?? 'Produit numérique',
            'image' => $item->product?->primaryImage?->url,
            'date' => $order->created_at?->toDateString(),
            'format' => $file ? strtoupper(pathinfo($file->original_name, PATHINFO_EXTENSION)) : null,
            'url' => $available ? URL::temporarySignedRoute(
                'orders.download', now()->addMinutes(30), ['order' => $order, 'item' => $item], absolute: false,
            ) : null,
        ];
    }
}

<?php

namespace App\Services\Orders;

use App\Models\Order;
use App\Models\Product;

class StockResult
{
    public function __construct(
        public readonly bool $success,
        public readonly ?int $productId = null,
        public readonly ?string $reason = null,
    ) {}
}

class OrderStockService
{
    public function decreaseForOrder(Order $order): StockResult
    {
        $deductions = [];
        $items = $order->items->reject(fn ($item) => $item->product_type === 'digital')->groupBy('product_id')->sortKeys();
        foreach ($items as $productId => $lines) {
            $product = Product::whereKey($productId)
                ->lockForUpdate()
                ->first();

            if (!$product) {
                return new StockResult(
                    success: false,
                    productId: $productId,
                    reason: 'Product no longer exists'
                );
            }

            if (!$product->tracksStock()) {
                continue;
            }

            $quantity = $lines->sum('quantity');
            if ($product->available_stock < $quantity) {
                return new StockResult(
                    success: false,
                    productId: $product->id,
                    reason: 'Insufficient stock'
                );
            }

            $deductions[] = [$product, $quantity];
        }

        foreach ($deductions as [$product, $quantity]) {
            $product->decrement('stock_quantity', $quantity);
        }

        return new StockResult(success: true);
    }
}

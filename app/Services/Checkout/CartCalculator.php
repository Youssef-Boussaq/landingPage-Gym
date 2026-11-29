<?php

namespace App\Services\Checkout;

use App\Enums\ProductType;
use App\Models\Product;
use Illuminate\Validation\ValidationException;

class CartCalculator
{
    public static function sessionCart(string $mode): array
    {
        if ($mode === 'cart') {
            return session('cart', []);
        }

        $buyNow = $mode === 'buy_now' ? session('buy_now') : null;

        return $buyNow ? [['id' => (int) $buyNow['product_id'], 'quantity' => (int) $buyNow['quantity']]] : [];
    }

    public function calculate(array $cart): array
    {
        $productIds = collect($cart)
            ->pluck('id')
            ->unique()
            ->values();

        $products = Product::whereIn('id', $productIds)
            ->with('digitalDeliverable')
            ->lockForUpdate()
            ->get()
            ->keyBy('id');

        $subtotalInCentimes = 0;
        $physicalSubtotal = 0;
        $hasPhysical = false;
        $hasDigital = false;

        foreach ($cart as $item) {
            $product = $products->get($item['id']);

            if (!$product) {
                throw ValidationException::withMessages(['cart' => 'Un produit de votre panier n’existe plus.']);
            }

            $quantity = (int) $item['quantity'];

            if ($quantity < 1) {
                throw ValidationException::withMessages(['cart' => 'Une quantité de votre panier est invalide.']);
            }

            if (!$product->is_active) {
                throw ValidationException::withMessages(['cart' => "Le produit {$product->title} n’est plus disponible."]);
            }

            if (
                $product->tracksStock() &&
                $product->available_stock < $quantity
            ) {
                throw ValidationException::withMessages([
                    'cart' => "Stock insuffisant pour « {$product->title} ». Quantité demandée : {$quantity}. Stock disponible : {$product->available_stock}.",
                ]);
            }

            $unitPrice = $product->sale_price ?? $product->price;

            $lineTotal = (int) round((float) $unitPrice * 100) * $quantity;
            $subtotalInCentimes += $lineTotal;

            if ($product->type === ProductType::DIGITAL) {
                if (!$product->digitalDeliverable) {
                    throw ValidationException::withMessages(['cart' => 'Un produit numérique est indisponible.']);
                }
                $hasDigital = true;
            } else {
                $hasPhysical = true;
                $physicalSubtotal += $lineTotal;
            }
        }

        $shippingFee = !$hasPhysical || $physicalSubtotal > 25_000 ? 0 : 35;

        return [
            'products' => $products,
            'has_physical' => $hasPhysical,
            'has_digital' => $hasDigital,
            'subtotal' => $subtotalInCentimes / 100.0,
            'shipping_fee' => $shippingFee,
            'total' => ($subtotalInCentimes + $shippingFee * 100) / 100.0,
        ];
    }
}

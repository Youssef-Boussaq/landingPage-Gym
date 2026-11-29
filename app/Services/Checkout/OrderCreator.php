<?php

namespace App\Services\Checkout;

use App\Enums\OrderStatus;
use App\Enums\PaymentStatus;
use App\Enums\ProductType;
use App\Models\AmeexCity;
use App\Models\Order;
use Illuminate\Support\Str;

class OrderCreator
{
    public function create(
        array $validated,
        array $cart,
        array $calculation,
        ?int $userId,
        ?string $guestToken,
        string $customerName,
        ?string $customerEmail,
        ?string $checkoutKey = null,
    ): Order {
        $city = $calculation['has_physical'] ? AmeexCity::query()
            ->where('active', true)
            ->findOrFail((int) $validated['city']) : null;

        $order = Order::create([
            'user_id' => $userId,
            'guest_token' => $guestToken,
            'order_number' => 'ORD-' . now()->format('Y') . '-' . strtoupper(Str::random(8)),
            'status' => OrderStatus::PENDING,
            'payment_status' => PaymentStatus::PENDING,
            'total_amount' => $calculation['total'],
            'shipping_fee' => $calculation['shipping_fee'],
            'payment_method' => $validated['payment_method'],
            'checkout_key' => $checkoutKey,
            'transaction_id' => null,
            'customer_name' => $customerName,
            'customer_email' => $customerEmail,
            'customer_phone' => $city ? ($validated['customer_phone'] ?? null) : null,
            'shipping_address' => $city ? ($validated['shipping_address'] ?? null) : null,
            'city' => $city?->name,
            'postal_code' => $city ? ($validated['shipping_postal_code'] ?? null) : null,
        ]);

        foreach ($cart as $item) {
            $product = $calculation['products']->get($item['id']);
            $unitPrice = $product->sale_price ?? $product->price;

            $order->items()->create([
                'product_id' => $product->id,
                'product_type' => $product->type->value,
                'digital_deliverable_id' => $product->type === ProductType::DIGITAL ? $product->digitalDeliverable->id : null,
                'quantity' => (int) $item['quantity'],
                'unit_price' => $unitPrice,
            ]);
        }

        return $order;
    }
}

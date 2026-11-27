<?php

use App\Enums\OrderStatus;
use App\Enums\PaymentStatus;
use App\Models\Order;
use App\Models\User;
use Illuminate\Support\Str;

beforeEach(function () {
    $this->withoutVite();
});

// ─────────────────────────────────────────────────────────────────────────────
// Scope A — Cart Recovery After Stripe Cancellation
// ─────────────────────────────────────────────────────────────────────────────

test('cart is restored in session when stripe checkout is cancelled for a cart checkout', function () {
    $user  = User::factory()->create(['role' => 'customer']);
    $order = Order::factory()->create([
        'user_id'        => $user->id,
        'guest_token'    => null,
        'payment_method' => 'stripe',
        'status'         => OrderStatus::PENDING,
        'payment_status' => PaymentStatus::PENDING,
    ]);

    $cartSnapshot = [
        'mode'     => 'cart',
        'order_id' => $order->id,
        'cart'     => [
            ['id' => 1, 'title' => 'Protein Powder', 'price' => 299.00, 'quantity' => 2, 'type' => 'physical'],
        ],
    ];

    $response = $this->actingAs($user)
        ->withSession(['stripe_cart_snapshot' => $cartSnapshot])
        ->get(route('checkout.cancel', $order));

    $response->assertRedirect(route('store.index'));

    // Cart must be restored in the session
    $response->assertSessionHas('cart', $cartSnapshot['cart']);

    // Snapshot must be cleared
    $response->assertSessionMissing('stripe_cart_snapshot');

    // Flash message should mention restoration
    $response->assertSessionHas('error', 'Le paiement a été annulé. Votre panier a été restauré.');
});

test('buy_now is restored in session when stripe checkout is cancelled for a buy_now checkout', function () {
    $user  = User::factory()->create(['role' => 'customer']);
    $order = Order::factory()->create([
        'user_id'        => $user->id,
        'guest_token'    => null,
        'payment_method' => 'stripe',
        'status'         => OrderStatus::PENDING,
        'payment_status' => PaymentStatus::PENDING,
    ]);

    $buyNow = ['product_id' => 42, 'quantity' => 1, 'variant_id' => null];

    $cartSnapshot = [
        'mode'     => 'buy_now',
        'order_id' => $order->id,
        'buy_now'  => $buyNow,
    ];

    $response = $this->actingAs($user)
        ->withSession(['stripe_cart_snapshot' => $cartSnapshot])
        ->get(route('checkout.cancel', $order));

    $response->assertRedirect(route('store.index'));
    $response->assertSessionHas('buy_now', $buyNow);
    $response->assertSessionMissing('stripe_cart_snapshot');
    $response->assertSessionHas('error', 'Le paiement a été annulé. Votre panier a été restauré.');
});

test('cart is not restored when already-paid order cancel is visited', function () {
    $user  = User::factory()->create(['role' => 'customer']);
    $order = Order::factory()->create([
        'user_id'        => $user->id,
        'guest_token'    => null,
        'payment_method' => 'stripe',
        'status'         => OrderStatus::PAID,
        'payment_status' => PaymentStatus::PAID,
    ]);

    $cartSnapshot = [
        'mode'     => 'cart',
        'order_id' => $order->id,
        'cart'     => [['id' => 1, 'title' => 'Hat', 'price' => 59.00, 'quantity' => 1, 'type' => 'physical']],
    ];

    // Even if a snapshot exists, the paid-order path redirects to success, not store.index
    $response = $this->actingAs($user)
        ->withSession(['stripe_cart_snapshot' => $cartSnapshot])
        ->get(route('checkout.cancel', $order));

    $response->assertRedirect(route('checkout.success', $order));

    // Session snapshot should still be present (we bailed out before restoring)
    $response->assertSessionHas('stripe_cart_snapshot');
});

test('cart snapshot is cleared on successful stripe payment', function () {
    $user  = User::factory()->create(['role' => 'customer']);
    $order = Order::factory()->create([
        'user_id'        => $user->id,
        'guest_token'    => null,
        'payment_method' => 'stripe',
        'status'         => OrderStatus::PAID,
        'payment_status' => PaymentStatus::PAID,
    ]);

    $cartSnapshot = [
        'mode'     => 'cart',
        'order_id' => $order->id,
        'cart'     => [['id' => 5, 'title' => 'Shaker', 'price' => 49.00, 'quantity' => 1, 'type' => 'physical']],
    ];

    $response = $this->actingAs($user)
        ->withSession([
            'stripe_cart_snapshot' => $cartSnapshot,
            'last_checkout_mode'   => 'cart',
        ])
        ->get(route('checkout.success', $order));

    $response->assertSuccessful();
    $response->assertSessionMissing('stripe_cart_snapshot');
});

test('snapshot for a different order is not restored when cancelling', function () {
    $user   = User::factory()->create(['role' => 'customer']);
    $order  = Order::factory()->create([
        'user_id'        => $user->id,
        'guest_token'    => null,
        'payment_method' => 'stripe',
        'status'         => OrderStatus::PENDING,
        'payment_status' => PaymentStatus::PENDING,
    ]);

    // Snapshot belongs to a different order ID (e.g. 9999)
    $cartSnapshot = [
        'mode'     => 'cart',
        'order_id' => 9999,
        'cart'     => [['id' => 1, 'title' => 'Old Item', 'price' => 100.00, 'quantity' => 1, 'type' => 'physical']],
    ];

    $response = $this->actingAs($user)
        ->withSession(['stripe_cart_snapshot' => $cartSnapshot])
        ->get(route('checkout.cancel', $order));

    $response->assertRedirect(route('store.index'));

    // Cart should NOT have been restored (snapshot order_id mismatch)
    $response->assertSessionMissing('cart');

    // Snapshot should still be present (we did not clear it)
    $response->assertSessionHas('stripe_cart_snapshot');

    // Flash message should be generic (no "restauré")
    $response->assertSessionHas('error', 'Le paiement a été annulé.');
});

test('guest cart is restored from snapshot when guest cancels stripe checkout', function () {
    $guestToken = (string) Str::uuid();
    $order      = Order::factory()->create([
        'user_id'        => null,
        'guest_token'    => $guestToken,
        'payment_method' => 'stripe',
        'status'         => OrderStatus::PENDING,
        'payment_status' => PaymentStatus::PENDING,
    ]);

    $cart = [['id' => 7, 'title' => 'Resistance Band', 'price' => 79.00, 'quantity' => 3, 'type' => 'physical']];

    $cartSnapshot = [
        'mode'     => 'cart',
        'order_id' => $order->id,
        'cart'     => $cart,
    ];

    $response = $this->withCookie('guest_token', $guestToken)
        ->withSession(['stripe_cart_snapshot' => $cartSnapshot])
        ->get(route('checkout.cancel', $order));

    $response->assertRedirect(route('store.index'));
    $response->assertSessionHas('cart', $cart);
    $response->assertSessionMissing('stripe_cart_snapshot');
    $response->assertSessionHas('error', 'Le paiement a été annulé. Votre panier a été restauré.');
});


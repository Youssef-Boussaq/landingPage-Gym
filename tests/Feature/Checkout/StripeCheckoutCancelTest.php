<?php

use App\Enums\OrderStatus;
use App\Enums\PaymentStatus;
use App\Models\Order;
use App\Models\User;
use Illuminate\Support\Str;

beforeEach(function () {
    $this->withoutVite();
});

test('authenticated order owner is redirected gracefully when cancelling Stripe checkout', function () {
    $user = User::factory()->create(['role' => 'customer']);
    $order = Order::factory()->create([
        'user_id' => $user->id,
        'guest_token' => null,
        'payment_method' => 'stripe',
        'status' => OrderStatus::PENDING,
        'payment_status' => PaymentStatus::PENDING,
    ]);

    $response = $this->actingAs($user)
        ->get(route('checkout.cancel', $order));

    $response->assertRedirect(route('store.index'));
    $response->assertSessionHas('error', 'Le paiement a été annulé.');
});

test('guest order owner is redirected gracefully when cancelling Stripe checkout', function () {
    $guestToken = (string) Str::uuid();
    $order = Order::factory()->create([
        'user_id' => null,
        'guest_token' => $guestToken,
        'payment_method' => 'stripe',
        'status' => OrderStatus::PENDING,
        'payment_status' => PaymentStatus::PENDING,
    ]);

    $response = $this->withCookie('guest_token', $guestToken)
        ->get(route('checkout.cancel', $order));

    $response->assertRedirect(route('store.index'));
    $response->assertSessionHas('error', 'Le paiement a été annulé.');
});

test('cancelling an already paid order redirects to checkout success instead', function () {
    $user = User::factory()->create(['role' => 'customer']);
    $order = Order::factory()->create([
        'user_id' => $user->id,
        'guest_token' => null,
        'payment_method' => 'stripe',
        'status' => OrderStatus::PAID,
        'payment_status' => PaymentStatus::PAID,
    ]);

    $response = $this->actingAs($user)
        ->get(route('checkout.cancel', $order));

    $response->assertRedirect(route('checkout.success', $order));
});

test('unauthorized user cannot access checkout cancel route for another order', function () {
    $owner = User::factory()->create(['role' => 'customer']);
    $otherUser = User::factory()->create(['role' => 'customer']);

    $order = Order::factory()->create([
        'user_id' => $owner->id,
        'guest_token' => null,
        'payment_method' => 'stripe',
        'status' => OrderStatus::PENDING,
        'payment_status' => PaymentStatus::PENDING,
    ]);

    $this->actingAs($otherUser)
        ->get(route('checkout.cancel', $order))
        ->assertForbidden();

    $this->withCookie('guest_token', (string) Str::uuid())
        ->get(route('checkout.cancel', $order))
        ->assertForbidden();
});


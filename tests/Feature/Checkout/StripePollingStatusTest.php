<?php

use App\Enums\OrderStatus;
use App\Enums\PaymentStatus;
use App\Models\Order;
use App\Models\User;
use Illuminate\Support\Str;

test('stripe polling status endpoint returns pending payment status for authenticated owner', function () {
    $user = User::factory()->create(['role' => 'customer']);
    $order = Order::factory()->create([
        'user_id' => $user->id,
        'guest_token' => null,
        'payment_method' => 'stripe',
        'status' => OrderStatus::PENDING,
        'payment_status' => PaymentStatus::PENDING,
    ]);

    $response = $this->actingAs($user)
        ->getJson("/checkout/success/{$order->id}/status");

    $response->assertOk()
        ->assertExactJson([
            'paid' => false,
            'status' => 'pending',
            'payment_status' => 'pending',
        ]);
});

test('stripe polling status endpoint returns paid status for guest owner once webhook marks order paid', function () {
    $guestToken = (string) Str::uuid();
    $order = Order::factory()->create([
        'user_id' => null,
        'guest_token' => $guestToken,
        'payment_method' => 'stripe',
        'status' => OrderStatus::PAID,
        'payment_status' => PaymentStatus::PAID,
    ]);

    $response = $this->withCredentials()
        ->withCookie('guest_token', $guestToken)
        ->getJson(route('checkout.status', $order));

    $response->assertOk()
        ->assertExactJson([
            'paid' => true,
            'status' => 'paid',
            'payment_status' => 'paid',
        ]);
});

test('unauthorized user or mismatched guest token cannot poll order status', function () {
    $guestToken = (string) Str::uuid();
    $order = Order::factory()->create([
        'user_id' => null,
        'guest_token' => $guestToken,
        'payment_method' => 'stripe',
        'status' => OrderStatus::PENDING,
        'payment_status' => PaymentStatus::PENDING,
    ]);

    $otherUser = User::factory()->create(['role' => 'customer']);

    $this->actingAs($otherUser)
        ->getJson(route('checkout.status', $order))
        ->assertForbidden();

    $this->withCredentials()
        ->withCookie('guest_token', (string) Str::uuid())
        ->getJson(route('checkout.status', $order))
        ->assertForbidden();
});

<?php

use App\Enums\OrderStatus;
use App\Enums\PaymentStatus;
use App\Models\Order;
use App\Models\User;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->withoutVite();
});

test('guest orders are claimed on registration and remain accessible to the new user', function () {
    $guestToken = (string) Str::uuid();
    $otherGuestToken = (string) Str::uuid();

    $guestOrder = Order::factory()->create([
        'user_id' => null,
        'guest_token' => $guestToken,
        'payment_method' => 'cash',
        'status' => OrderStatus::PENDING,
        'payment_status' => PaymentStatus::PENDING,
    ]);

    $unrelatedGuestOrder = Order::factory()->create([
        'user_id' => null,
        'guest_token' => $otherGuestToken,
    ]);

    $registerResponse = $this->withCookie('guest_token', $guestToken)
        ->post('/register', [
            'name' => 'Guest Customer',
            'email' => 'guest-customer@example.com',
            'password' => 'password',
            'password_confirmation' => 'password',
        ]);

    $registerResponse->assertRedirect(route('store.index', absolute: false));
    $this->assertAuthenticated();

    $user = User::where('email', 'guest-customer@example.com')->firstOrFail();

    expect($guestOrder->fresh()->user_id)->toBe($user->id);
    expect($unrelatedGuestOrder->fresh()->user_id)->toBeNull();

    // Accessible both with and without the original guest_token cookie
    $this->actingAs($user)
        ->get(route('orders.show', $guestOrder))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Store/Orders/Show')
            ->where('order.id', $guestOrder->id)
        );

    $this->actingAs($user)
        ->get(route('checkout.success', $guestOrder))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Store/Checkout/Success')
            ->where('order.id', $guestOrder->id)
        );

    $this->actingAs($user)
        ->getJson(route('checkout.status', $guestOrder))
        ->assertOk();
});

test('guest orders are claimed on login and remain accessible to the authenticated user', function () {
    $guestToken = (string) Str::uuid();
    $user = User::factory()->create(['role' => 'customer']);

    $guestOrder = Order::factory()->create([
        'user_id' => null,
        'guest_token' => $guestToken,
        'payment_method' => 'stripe',
        'status' => OrderStatus::PAID,
        'payment_status' => PaymentStatus::PAID,
    ]);

    $loginResponse = $this->withCookie('guest_token', $guestToken)
        ->post('/login', [
            'email' => $user->email,
            'password' => 'password',
        ]);

    $loginResponse->assertRedirect(route('store.index', absolute: false));
    $this->assertAuthenticatedAs($user);

    expect($guestOrder->fresh()->user_id)->toBe($user->id);

    $this->actingAs($user)
        ->get(route('orders.show', $guestOrder))
        ->assertOk();

    $this->actingAs($user)
        ->get(route('checkout.success', $guestOrder))
        ->assertOk();

    $this->actingAs($user)
        ->getJson(route('checkout.status', $guestOrder))
        ->assertOk()
        ->assertJsonPath('paid', true);
});

test('authenticated user with matching guest_token cookie can still access unclaimed guest order', function () {
    $guestToken = (string) Str::uuid();
    $user = User::factory()->create(['role' => 'customer']);

    $unclaimedOrder = Order::factory()->create([
        'user_id' => null,
        'guest_token' => $guestToken,
        'payment_method' => 'cash',
        'status' => OrderStatus::PENDING,
        'payment_status' => PaymentStatus::PENDING,
    ]);

    $this->actingAs($user)
        ->withCookie('guest_token', $guestToken)
        ->get(route('orders.show', $unclaimedOrder))
        ->assertOk();

    $this->actingAs($user)
        ->withCookie('guest_token', $guestToken)
        ->get(route('checkout.success', $unclaimedOrder))
        ->assertOk();

    $this->actingAs($user)
        ->withCredentials()
        ->withCookie('guest_token', $guestToken)
        ->getJson(route('checkout.status', $unclaimedOrder))
        ->assertOk();
});

test('authenticated user cannot access another users claimed order even with matching guest_token cookie', function () {
    $guestToken = (string) Str::uuid();
    $owner = User::factory()->create(['role' => 'customer']);
    $otherUser = User::factory()->create(['role' => 'customer']);

    $claimedOrder = Order::factory()->create([
        'user_id' => $owner->id,
        'guest_token' => $guestToken,
        'payment_method' => 'cash',
        'status' => OrderStatus::PENDING,
        'payment_status' => PaymentStatus::PENDING,
    ]);

    $this->actingAs($otherUser)
        ->withCookie('guest_token', $guestToken)
        ->get(route('orders.show', $claimedOrder))
        ->assertForbidden();

    $this->actingAs($otherUser)
        ->withCookie('guest_token', $guestToken)
        ->get(route('checkout.success', $claimedOrder))
        ->assertForbidden();

    $this->actingAs($otherUser)
        ->withCredentials()
        ->withCookie('guest_token', $guestToken)
        ->getJson(route('checkout.status', $claimedOrder))
        ->assertForbidden();
});

<?php

use App\Models\User;

test('login screen can be rendered', function () {
    $response = $this->get('/login');

    $response->assertStatus(200);
});

test('users can authenticate using the login screen', function () {
    $user = User::factory()->create();

    $response = $this->post('/login', [
        'email' => $user->email,
        'password' => 'password',
    ]);

    $this->assertAuthenticated();
    $response->assertRedirect(route('store.index', absolute: false));
});

test('administrators land in the administration panel after login', function () {
    $admin = User::factory()->admin()->create();

    $this->post(route('login'), ['email' => $admin->email, 'password' => 'password'])
        ->assertRedirect(route('admin.dashboard', absolute: false));
});

test('customers return to their intended checkout after login', function () {
    $customer = User::factory()->create(['role' => 'customer']);
    $checkout = route('checkout.index', ['mode' => 'buy_now']);

    $this->withSession(['url.intended' => $checkout])
        ->post(route('login'), ['email' => $customer->email, 'password' => 'password'])
        ->assertRedirect($checkout);
});

test('customers cannot be redirected into administration after login', function () {
    $customer = User::factory()->create(['role' => 'customer']);

    $this->get(route('admin.dashboard'))->assertRedirect(route('login'));
    $this->post(route('login'), ['email' => $customer->email, 'password' => 'password'])
        ->assertRedirect(route('store.index', absolute: false));
    $this->get(route('admin.dashboard'))->assertForbidden();
});

test('users can not authenticate with invalid password', function () {
    $user = User::factory()->create();

    $this->post('/login', [
        'email' => $user->email,
        'password' => 'wrong-password',
    ]);

    $this->assertGuest();
});

test('users can logout', function () {
    $user = User::factory()->create();

    $response = $this->actingAs($user)->post('/logout');

    $this->assertGuest();
    $response->assertRedirect('/');
});

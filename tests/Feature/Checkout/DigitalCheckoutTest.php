<?php

use App\Models\AmeexCity;
use App\Models\Order;
use App\Models\Product;
use App\Services\Stripe\StripeCheckoutService;
use Illuminate\Support\Str;
use Stripe\Checkout\Session;
use Stripe\Exception\ApiConnectionException;

function digitalCheckoutProduct(): Product
{
    $product = Product::factory()->create([
        'type' => 'digital', 'price' => 300, 'sale_price' => null,
        'manage_stock' => true, 'stock_quantity' => 0, 'is_active' => true,
    ]);
    $product->digitalDeliverable()->create([
        'path' => 'files/test.pdf', 'original_name' => 'test.pdf', 'mime_type' => 'application/pdf', 'size' => 100,
    ]);

    return $product;
}

function digitalCheckoutIdentity(): array
{
    return ['customer_name' => 'Client numérique', 'customer_email' => 'client@example.test'];
}

test('a digital Buy Now order uses stripe at zero shipping and snapshots the private file', function () {
    $product = digitalCheckoutProduct();
    $this->mock(StripeCheckoutService::class)->shouldReceive('createSession')->once()
        ->andReturn(Session::constructFrom(['id' => 'cs_test_digital', 'url' => 'https://checkout.stripe.com/test']));

    $this->post(route('checkout.buy-now'), ['product_id' => $product->id, 'quantity' => 1])
        ->assertRedirect(route('checkout.index', ['mode' => 'buy_now']));
    $this->post(route('checkout.store'), [...digitalCheckoutIdentity(), 'checkout_mode' => 'buy_now', 'payment_method' => 'stripe'])
        ->assertRedirect('https://checkout.stripe.com/test');

    $order = Order::firstOrFail();
    expect((float) $order->shipping_fee)->toBe(0.0)->and((float) $order->total_amount)->toBe(300.0);
    expect($order->city)->toBeNull()->and($order->items()->first()->digital_deliverable_id)->toBe($product->digitalDeliverable->id);
    $this->assertDatabaseCount('inventory_movements', 0);
});

test('mixed checkout rejects cash and calculates shipping from physical products only', function () {
    $digital = digitalCheckoutProduct();
    $physical = Product::factory()->create(['type' => 'physical', 'price' => 40, 'sale_price' => null, 'manage_stock' => false, 'is_active' => true]);
    $city = AmeexCity::create(['ameex_id' => 8000, 'name' => 'Rabat', 'active' => true]);
    $this->withSession(['cart' => [['id' => $digital->id, 'quantity' => 1], ['id' => $physical->id, 'quantity' => 1]]]);
    $payload = [...digitalCheckoutIdentity(), 'checkout_mode' => 'cart', 'customer_phone' => '0612345678', 'shipping_address' => '10 Rue de Rabat', 'city' => $city->id];

    $this->mock(StripeCheckoutService::class)->shouldReceive('createSession')->once()
        ->andReturn(Session::constructFrom(['id' => 'cs_test_mixed', 'url' => 'https://checkout.stripe.com/test']));
    $this->post(route('checkout.store'), [...$payload, 'payment_method' => 'cash'])->assertSessionHasErrors('payment_method');
    $this->assertDatabaseCount('orders', 0);
    $this->post(route('checkout.store'), [...$payload, 'payment_method' => 'stripe'])->assertRedirect('https://checkout.stripe.com/test');
    $order = Order::firstOrFail();
    expect((float) $order->shipping_fee)->toBe(35.0)->and((float) $order->total_amount)->toBe(375.0);
});

test('retrying the same Stripe checkout after a connection failure reuses the order', function () {
    $product = digitalCheckoutProduct();
    $this->withCookie('guest_token', (string) Str::uuid())
        ->withSession(['buy_now' => ['product_id' => $product->id, 'quantity' => 1]]);
    $stripe = $this->mock(StripeCheckoutService::class);
    $stripe->shouldReceive('createSession')->once()->andThrow(new ApiConnectionException('test connection failure'));
    $stripe->shouldReceive('createSession')->once()
        ->andReturn(Session::constructFrom(['id' => 'cs_test_retry', 'url' => 'https://checkout.stripe.com/test']));
    $payload = [...digitalCheckoutIdentity(), 'checkout_mode' => 'buy_now', 'payment_method' => 'stripe', 'checkout_token' => (string) Str::uuid()];

    $this->from(route('checkout.index', ['mode' => 'buy_now']))
        ->post(route('checkout.store'), $payload)->assertSessionHasErrors('payment_method');
    $order = Order::firstOrFail();
    $this->post(route('checkout.store'), $payload)->assertRedirect('https://checkout.stripe.com/test');
    $this->assertDatabaseCount('orders', 1);
    expect($order->refresh()->stripe_session_id)->toBe('cs_test_retry');
});

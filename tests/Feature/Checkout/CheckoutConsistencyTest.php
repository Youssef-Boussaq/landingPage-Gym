<?php

use App\Events\OrderCreated;
use App\Models\AmeexCity;
use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use App\Services\Checkout\CartCalculator;
use App\Services\Orders\InventoryService;
use App\Services\Stripe\StripeCheckoutService;
use Illuminate\Support\Facades\Event;
use Inertia\Testing\AssertableInertia as Assert;
use Mockery\MockInterface;
use Stripe\ApiRequestor;
use Stripe\Checkout\Session;
use Stripe\HttpClient\ClientInterface;
use Stripe\HttpClient\CurlClient;

beforeEach(function () {
    $this->withoutVite();
    Event::fake([OrderCreated::class]);
    $this->activeCity = AmeexCity::create([
        'ameex_id' => 101,
        'name' => 'Casablanca',
        'active' => true,
    ]);
    $this->inactiveCity = AmeexCity::create([
        'ameex_id' => 202,
        'name' => 'Inactive City',
        'active' => false,
    ]);
});

function checkoutConsistencyPayload(int $cityId, string $paymentMethod = 'cash'): array
{
    return [
        'checkout_mode' => 'cart',
        'customer_name' => 'Guest Customer',
        'customer_email' => '',
        'customer_phone' => '0612345678',
        'shipping_address' => '12 Rue Example, Casablanca',
        'city' => (string) $cityId,
        'shipping_postal_code' => '20000',
        'payment_method' => $paymentMethod,
    ];
}

function checkoutConsistencyProduct(float $price): Product
{
    return Product::factory()->create([
        'type' => 'physical',
        'price' => $price,
        'sale_price' => null,
        'manage_stock' => false,
        'is_active' => true,
    ]);
}

test('shipping is 35 DH at a 250 DH subtotal', function () {
    $product = checkoutConsistencyProduct(250.00);

    $calculation = app(CartCalculator::class)->calculate([
        ['id' => $product->id, 'quantity' => 1],
    ]);

    expect($calculation['subtotal'])->toBe(250.0)
        ->and($calculation['shipping_fee'])->toBe(35)
        ->and($calculation['total'])->toBe(285.0);
});

test('shipping is free at a 250.01 DH subtotal', function () {
    $product = checkoutConsistencyProduct(250.01);

    $calculation = app(CartCalculator::class)->calculate([
        ['id' => $product->id, 'quantity' => 1],
    ]);

    expect($calculation['subtotal'])->toBe(250.01)
        ->and($calculation['shipping_fee'])->toBe(0)
        ->and($calculation['total'])->toBe(250.01);
});

test('mixed decimal prices totaling 250 DH still incur shipping', function () {
    $first = checkoutConsistencyProduct(32.13);
    $second = checkoutConsistencyProduct(153.61);

    $calculation = app(CartCalculator::class)->calculate([
        ['id' => $first->id, 'quantity' => 3],
        ['id' => $second->id, 'quantity' => 1],
    ]);

    expect($calculation['subtotal'])->toBe(250.0)
        ->and($calculation['shipping_fee'])->toBe(35)
        ->and($calculation['total'])->toBe(285.0);
});

test('checkout page offers only active AMEEX cities', function () {
    $response = $this->withSession([
        'cart' => [[
            'id' => 1,
            'title' => 'Test product',
            'price' => 100,
            'quantity' => 1,
            'type' => 'physical',
        ]],
    ])->get(route('checkout.index'));

    $response->assertOk()->assertInertia(fn (Assert $page) => $page
        ->component('Store/Checkout/Index')
        ->has('ameexCities', 1)
        ->where('ameexCities.0.id', $this->activeCity->id)
        ->where('ameexCities.0.name', 'Casablanca')
    );
});

test('empty checkout returns to the storefront cart page', function () {
    $this->get(route('checkout.index'))->assertRedirect(route('store.cart.index'));

    $this->get(route('store.cart.index'))->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Store/Cart/Index')
            ->has('cart', 0)
        );
});

test('guest COD checkout succeeds without an email and persists the selected city and postal code', function () {
    $product = checkoutConsistencyProduct(100);

    $this->mock(InventoryService::class, function (MockInterface $mock) {
        $mock->shouldReceive('reserveStock')->once();
    });

    $response = $this->withSession([
        'cart' => [['id' => $product->id, 'quantity' => 1]],
    ])->post(route('checkout.store'), checkoutConsistencyPayload($this->activeCity->id));

    $order = Order::query()->firstOrFail();

    $response->assertRedirect(route('checkout.success', $order));
    expect($order->customer_email)->toBeNull()
        ->and($order->customer_phone)->toBe('0612345678')
        ->and($order->city)->toBe('Casablanca')
        ->and($order->postal_code)->toBe('20000');
});

test('guest Stripe checkout succeeds without an email and omits customer_email from Stripe parameters', function () {
    $product = checkoutConsistencyProduct(100);

    $this->mock(StripeCheckoutService::class, function (MockInterface $mock) {
        $mock->shouldReceive('createSession')
            ->once()
            ->withArgs(function (Order $order, ?string $email) {
                return $order->customer_email === null && $email === null;
            })
            ->andReturn(Session::constructFrom([
                'id' => 'cs_test_checkout_consistency',
                'url' => 'https://checkout.stripe.com/test',
                'payment_intent' => null,
            ]));
    });

    $response = $this->withSession([
        'cart' => [['id' => $product->id, 'quantity' => 1]],
    ])->post(route('checkout.store'), checkoutConsistencyPayload($this->activeCity->id, 'stripe'));

    $response->assertRedirect('https://checkout.stripe.com/test');
    expect(Order::query()->firstOrFail()->customer_email)->toBeNull();
});

test('Stripe Checkout Session omits customer_email when it is absent', function () {
    $product = checkoutConsistencyProduct(100);
    $order = Order::factory()->create([
        'customer_email' => null,
        'shipping_fee' => 35,
    ]);
    $order->items()->create([
        'product_id' => $product->id,
        'quantity' => 1,
        'unit_price' => 100,
    ]);

    $stripeClient = new class implements ClientInterface {
        public array $requests = [];

        public function request($method, $absUrl, $headers, $params, $hasFile, $apiMode = 'v1', $maxNetworkRetries = null)
        {
            $this->requests[] = $params;

            return [
                json_encode([
                    'id' => 'cs_test_without_customer_email',
                    'object' => 'checkout.session',
                    'url' => 'https://checkout.stripe.com/test',
                ]),
                200,
                ['Request-Id' => 'req_checkout_consistency'],
            ];
        }
    };

    config(['services.stripe.secret' => 'sk_test_checkout_consistency']);
    ApiRequestor::setHttpClient($stripeClient);

    try {
        $session = app(StripeCheckoutService::class)->createSession($order, null);

        expect($session->id)->toBe('cs_test_without_customer_email')
            ->and($stripeClient->requests)->toHaveCount(1)
            ->and($stripeClient->requests[0])->not->toHaveKey('customer_email');
    } finally {
        ApiRequestor::setHttpClient(new CurlClient());
    }
});

test('checkout rejects a city that is not active for AMEEX', function () {
    $product = checkoutConsistencyProduct(100);

    $response = $this->withSession([
        'cart' => [['id' => $product->id, 'quantity' => 1]],
    ])->post(route('checkout.store'), checkoutConsistencyPayload($this->inactiveCity->id));

    $response->assertSessionHasErrors('city');
    expect(Order::query()->count())->toBe(0);
});

test('authenticated physical checkout still requires a delivery phone', function () {
    $user = User::factory()->create(['role' => 'customer']);
    $product = checkoutConsistencyProduct(100);
    $payload = checkoutConsistencyPayload($this->activeCity->id);
    $payload['customer_phone'] = '';

    $response = $this->actingAs($user)->withSession([
        'cart' => [['id' => $product->id, 'quantity' => 1]],
    ])->post(route('checkout.store'), $payload);

    $response->assertSessionHasErrors('customer_phone');
    expect(Order::query()->count())->toBe(0);
});

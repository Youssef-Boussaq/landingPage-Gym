<?php

use App\Enums\PaymentStatus;
use App\Mail\OrderEventMail;
use App\Models\Order;
use App\Models\Product;
use App\Models\StripeWebhookEvent;
use App\Models\User;
use App\Services\Orders\OrderPaymentService;
use App\Services\Stripe\StripeCheckoutService;
use App\Services\Stripe\StripeWebhookService;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\URL;

function digitalDeliveryOrder(?User $owner): Order
{
    Storage::fake('digital');
    Storage::disk('digital')->put('files/guide.pdf', 'document de test');
    $product = Product::factory()->create(['type' => 'digital', 'manage_stock' => true]);
    $file = $product->digitalDeliverable()->create([
        'path' => 'files/guide.pdf', 'original_name' => 'guide.pdf', 'mime_type' => 'application/pdf', 'size' => 16,
    ]);
    $order = Order::factory()->create([
        'user_id' => $owner?->id, 'guest_token' => $owner ? null : 'guest-fixture-token',
        'payment_method' => 'stripe', 'payment_status' => 'pending', 'status' => 'pending', 'total_amount' => 120,
        'stripe_session_id' => 'cs_test_delivery', 'stripe_payment_intent_id' => 'pi_test_delivery',
    ]);
    $order->items()->create([
        'product_id' => $product->id, 'product_type' => 'digital', 'digital_deliverable_id' => $file->id,
        'quantity' => 1, 'unit_price' => 120,
    ]);

    return $order;
}

function sendDigitalStripeEvent($test, string $id, string $type, array $event, bool $valid = true)
{
    config(['services.stripe.webhook_secret' => 'whsec_test_fixture']);
    $body = json_encode(['id' => $id, 'type' => $type, 'data' => ['object' => $event]], JSON_THROW_ON_ERROR);
    $timestamp = time();
    $signature = hash_hmac('sha256', $timestamp.'.'.$body, $valid ? 'whsec_test_fixture' : 'invalid-fixture');

    return $test->call('POST', route('stripe.webhook'), [], [], [], [
        'CONTENT_TYPE' => 'application/json', 'HTTP_STRIPE_SIGNATURE' => "t=$timestamp,v1=$signature",
    ], $body);
}

test('verified paid checkout enables repeat private downloads until Stripe reports a full refund', function () {
    $owner = User::factory()->create();
    $order = digitalDeliveryOrder($owner);
    $item = $order->items()->firstOrFail();
    $url = route('orders.download', [$order, $item]);
    $event = [
        'id' => 'cs_test_delivery', 'payment_intent' => 'pi_test_delivery', 'payment_status' => 'paid',
        'amount_total' => 12000, 'currency' => 'mad', 'metadata' => ['order_id' => $order->id],
    ];

    $this->actingAs($owner)->get($url)->assertForbidden();
    sendDigitalStripeEvent($this, 'evt_bad', 'checkout.session.completed', $event, false)->assertBadRequest();
    sendDigitalStripeEvent($this, 'evt_wrong', 'checkout.session.completed', [...$event, 'amount_total' => 100])->assertOk();
    sendDigitalStripeEvent($this, 'evt_wrong_currency', 'checkout.session.completed', [...$event, 'currency' => 'usd'])->assertOk();
    sendDigitalStripeEvent($this, 'evt_wrong_session', 'checkout.session.completed', [...$event, 'id' => 'cs_test_unrelated'])->assertOk();
    sendDigitalStripeEvent($this, 'evt_pending', 'checkout.session.completed', [...$event, 'payment_status' => 'unpaid'])->assertOk();
    expect($order->refresh()->payment_status)->toBe(PaymentStatus::PENDING);

    sendDigitalStripeEvent($this, 'evt_paid', 'checkout.session.async_payment_succeeded', $event)->assertOk();
    sendDigitalStripeEvent($this, 'evt_paid', 'checkout.session.async_payment_succeeded', $event)->assertOk();
    expect($order->refresh()->payment_status)->toBe(PaymentStatus::PAID);
    $this->get(route('checkout.success', $order))->assertInertia(fn ($page) => $page
        ->where('paymentPending', false)
        ->has('downloads', 1)
        ->where('downloads.0.title', $item->product->title)
        ->missing('downloads.0.path')
    );
    $this->get(route('profile.edit'))->assertInertia(fn ($page) => $page
        ->has('downloads.data', 1)
        ->where('downloads.data.0.id', $item->id)
    );
    $this->assertDatabaseCount('inventory_movements', 0);
    $item->product->delete();
    $this->get($url)->assertDownload('guide.pdf');
    $this->get($url)->assertDownload('guide.pdf');
    $this->actingAs(User::factory()->create())->get($url)->assertForbidden();

    sendDigitalStripeEvent($this, 'evt_refund', 'charge.refunded', [
        'payment_intent' => 'pi_test_delivery', 'refunded' => true, 'currency' => 'mad', 'amount_refunded' => 12000,
    ])->assertOk();
    sendDigitalStripeEvent($this, 'evt_late_paid', 'checkout.session.completed', $event)->assertOk();
    $this->actingAs($owner)->get($url)->assertForbidden();
});

test('a paid guest needs the matching order cookie and a present file', function () {
    $order = digitalDeliveryOrder(null);
    $order->update(['payment_status' => 'paid']);
    $url = route('orders.download', [$order, $order->items()->firstOrFail()]);
    $this->get($url)->assertForbidden();
    $this->withCookie('guest_token', 'guest-fixture-token')->get($url)->assertDownload('guide.pdf');
    Storage::disk('digital')->delete('files/guide.pdf');
    $this->get($url)->assertNotFound();
});

test('expired Stripe checkout closes unpaid digital orders without giving access or attempting shipment', function () {
    $owner = User::factory()->create();
    $order = digitalDeliveryOrder($owner);
    sendDigitalStripeEvent($this, 'evt_expired', 'checkout.session.expired', [
        'id' => 'cs_test_delivery', 'metadata' => ['order_id' => $order->id],
    ])->assertOk();

    expect($order->refresh()->payment_status)->toBe(PaymentStatus::FAILED);
    $this->actingAs($owner)->get(route('orders.download', [$order, $order->items()->firstOrFail()]))->assertForbidden();
    $this->actingAs(User::factory()->admin()->create())->from(route('admin.orders.show', $order))
        ->post(route('admin.orders.ship', $order))->assertSessionHasErrors('ameex');
    $this->patch(route('admin.orders.status', $order), ['status' => 'confirmed'])->assertForbidden();
    $this->assertDatabaseCount('ameex_shipments', 0);
});

test('a signed guest link grants scoped access and expired download links are rejected', function () {
    $order = digitalDeliveryOrder(null);
    $order->update(['payment_status' => PaymentStatus::PAID]);
    $item = $order->items()->firstOrFail();
    $orderLink = URL::temporarySignedRoute('orders.guest-access', now()->addMinutes(15), ['order' => $order]);
    $download = URL::temporarySignedRoute('orders.download', now()->addMinute(), [$order, $item], absolute: false);

    $this->get($orderLink)->assertRedirect(route('orders.show', $order));
    $this->get($download)->assertDownload('guide.pdf');
    $this->travel(2)->minutes();
    $this->get($download)->assertForbidden();
    $this->get(route('orders.download', [$order, $item]))->assertDownload('guide.pdf');
    $this->travel(15)->minutes();
    $this->get($orderLink)->assertForbidden();
    $this->get(route('orders.download', [$order, $item]))->assertForbidden();
});

test('a Stripe event arriving before session persistence can finish on retry', function () {
    $order = digitalDeliveryOrder(User::factory()->create());
    $order->update(['stripe_session_id' => null, 'transaction_id' => null]);
    $event = StripeWebhookEvent::create([
        'stripe_event_id' => 'evt_test_early', 'event_type' => 'checkout.session.completed',
        'status' => 'pending',
        'payload' => json_encode([
            'id' => 'cs_test_delivery', 'payment_intent' => 'pi_test_delivery', 'payment_status' => 'paid',
            'amount_total' => 12000, 'currency' => 'mad', 'metadata' => ['order_id' => $order->id],
        ], JSON_THROW_ON_ERROR),
    ]);
    $service = app(StripeWebhookService::class);

    expect(fn () => $service->process($event->id))->toThrow(RuntimeException::class, 'has not been persisted');
    expect($order->refresh()->payment_status)->toBe(PaymentStatus::PENDING);
    $order->update(['stripe_session_id' => 'cs_test_delivery']);
    $service->process($event->id);
    expect($event->refresh()->status)->toBe('processed')
        ->and($order->refresh()->payment_status)->toBe(PaymentStatus::PAID);
});

test('paid digital order email attaches PDF, lists purchased product, and skips physical delivered email', function () {
    Mail::fake();
    $owner = User::factory()->create();
    $order = digitalDeliveryOrder($owner);

    app(OrderPaymentService::class)->markPaid(
        $order->id,
        'cs_test_delivery',
        'pi_test_delivery',
        12000,
        'mad',
    );

    Mail::assertSent(OrderEventMail::class, function (OrderEventMail $mail) use ($order) {
        if ($mail->emailView !== 'emails.orders.payment-successful' || !$mail->customerMessage) {
            return false;
        }

        $html = $mail->render();
        $productTitle = $order->items()->first()->product->title;

        return $mail->hasTo($order->customer_email)
            && str_contains($html, $productTitle)
            && str_contains($html, 'Télécharger mon produit maintenant')
            && $mail->hasAttachmentFromStorageDisk('digital', 'files/guide.pdf', 'guide.pdf', ['mime' => 'application/pdf']);
    });

    Mail::assertNotSent(OrderEventMail::class, fn (OrderEventMail $mail) => $mail->emailView === 'emails.orders.delivered');
});

test('checkout success with session_id reconciles a paid Stripe order synchronously and unlocks downloads', function () {
    $owner = User::factory()->create();
    $order = digitalDeliveryOrder($owner);
    $item = $order->items()->firstOrFail();

    $stripeMock = $this->mock(StripeCheckoutService::class);
    $stripeMock->shouldReceive('syncPaidOrderFromSession')
        ->once()
        ->withArgs(fn (Order $passedOrder, ?string $sessionId) => $passedOrder->id === $order->id && $sessionId === 'cs_test_delivery')
        ->andReturnUsing(function (Order $passedOrder) {
            app(OrderPaymentService::class)->markPaid(
                $passedOrder->id,
                'cs_test_delivery',
                'pi_test_delivery',
                12000,
                'mad',
            );
        });

    $this->actingAs($owner)
        ->get(route('checkout.success', $order) . '?session_id=cs_test_delivery')
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('Store/Checkout/Success')
            ->where('paymentPending', false)
            ->has('downloads', 1)
            ->where('downloads.0.id', $item->id)
        );
});

test('SMTP mail failure never crashes Stripe checkout or OrderMailer', function () {
    $order = digitalDeliveryOrder(User::factory()->create());

    Mail::shouldReceive('to')
        ->andThrow(new RuntimeException('535-5.7.8 Username and Password not accepted'));

    // Should catch exception and log instead of crashing checkout/payment lifecycle.
    \App\Support\OrderMailer::send($order, 'emails.orders.payment-successful', 'Paiement confirmé');

    expect($order->fresh()->id)->toBe($order->id);
});

test('all order email templates render cleanly without Blade errors', function () {
    $order = digitalDeliveryOrder(User::factory()->create());
    $order->update(['payment_status' => PaymentStatus::PAID]);

    $views = [
        'emails.orders.created',
        'emails.orders.confirmed',
        'emails.orders.shipped',
        'emails.orders.delivered',
        'emails.orders.cancelled',
        'emails.orders.payment-failed',
        'emails.orders.payment-successful',
    ];

    foreach ($views as $view) {
        $html = view($view, ['order' => $order, 'customerMessage' => true])->render();
        expect($html)->toContain($order->order_number);
    }
});

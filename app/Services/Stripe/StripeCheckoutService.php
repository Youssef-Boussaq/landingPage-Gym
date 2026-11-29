<?php

namespace App\Services\Stripe;

use App\Enums\PaymentStatus;
use App\Models\Order;
use App\Services\Orders\OrderPaymentService;
use Stripe\Checkout\Session;
use Stripe\Stripe;

class StripeCheckoutService
{
    public function createSession(Order $order, ?string $customerEmail): Session
    {
        Stripe::setApiKey(config('services.stripe.secret'));
        if ($order->stripe_session_id) {
            return Session::retrieve($order->stripe_session_id);
        }

        $lineItems = $order->items()
            ->with('product')
            ->get()
            ->map(function ($item) {
                return [
                    'price_data' => [
                        'currency' => 'mad',
                        'product_data' => [
                            'name' => $item->product->title,
                        ],
                        'unit_amount' => (int) round($item->unit_price * 100),
                    ],
                    'quantity' => $item->quantity,
                ];
            })
            ->values()
            ->toArray();

        if ($order->shipping_fee > 0) {
            $lineItems[] = [
                'price_data' => [
                    'currency' => 'mad',
                    'product_data' => [
                        'name' => 'Frais de livraison',
                    ],
                    'unit_amount' => (int) round($order->shipping_fee * 100),
                ],
                'quantity' => 1,
            ];
        }

        $sessionData = [
            'mode' => 'payment',
            'line_items' => $lineItems,
            'success_url' => route('checkout.success', $order) . '?session_id={CHECKOUT_SESSION_ID}',
            'cancel_url' => route('checkout.cancel', $order),
            'metadata' => [
                'order_id' => $order->id,
                'order_number' => $order->order_number,
            ],
            'payment_intent_data' => [
                'metadata' => [
                    'order_id' => $order->id,
                    'order_number' => $order->order_number,
                ],
            ],
        ];

        if ($customerEmail !== null && $customerEmail !== '') {
            $sessionData['customer_email'] = $customerEmail;
        }

        return Session::create($sessionData, ['idempotency_key' => 'fit-checkout-order-'.$order->order_number]);
    }

    /**
     * Reconcile a pending Stripe Checkout order directly with Stripe when the
     * customer returns to success/status (handles local dev without webhooks).
     */
    public function syncPaidOrderFromSession(Order $order, ?string $sessionId = null): void
    {
        if (
            $order->payment_method !== 'stripe'
            || $order->payment_status !== PaymentStatus::PENDING
            || !is_string($order->stripe_session_id)
            || $order->stripe_session_id === ''
            || !config('services.stripe.secret')
        ) {
            return;
        }

        if ($sessionId !== null && $sessionId !== '' && !hash_equals($order->stripe_session_id, $sessionId)) {
            return;
        }

        try {
            Stripe::setApiKey(config('services.stripe.secret'));
            $session = Session::retrieve($order->stripe_session_id);

            $paymentIntent = $session->payment_intent;
            if (is_object($paymentIntent) && isset($paymentIntent->id)) {
                $paymentIntent = $paymentIntent->id;
            }

            if (
                ($session->payment_status ?? null) !== 'paid'
                || !is_string($paymentIntent)
                || $paymentIntent === ''
                || !is_int($session->amount_total ?? null)
                || !is_string($session->currency ?? null)
                || (int) ($session->metadata['order_id'] ?? 0) !== $order->id
            ) {
                return;
            }

            app(OrderPaymentService::class)->markPaid(
                $order->id,
                $session->id,
                $paymentIntent,
                $session->amount_total,
                strtolower($session->currency),
            );
        } catch (\Throwable $exception) {
            report($exception);
        }
    }
}

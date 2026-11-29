<?php

namespace App\Services\Orders;

use App\Enums\OrderStatus;
use App\Enums\PaymentStatus;
use App\Events\PaymentFailed;
use App\Events\PaymentSuccessful;
use App\Models\Order;
use App\Services\Stripe\StripeRefundService;
use Illuminate\Support\Facades\DB;

class OrderPaymentService
{
    public function __construct(
        private OrderStockService $stockService,
        private StripeRefundService $refundService,
    ) {}

    public function markPaid(
        int $orderId,
        string $stripeSessionId,
        string $paymentIntentId,
        int $amount,
        string $currency,
    ): void {
        $result = DB::transaction(function () use (
            $orderId,
            $stripeSessionId,
            $paymentIntentId,
            $amount,
            $currency,
        ) {
            $order = Order::with('items')
                ->lockForUpdate()
                ->find($orderId);

            if (!$order || $order->payment_method !== 'stripe') {
                return ['status' => 'missing'];
            }

            $expectedSessionId = $order->stripe_session_id ?? $order->transaction_id;
            if (!$expectedSessionId && $order->payment_status === PaymentStatus::PENDING) {
                throw new \RuntimeException('Stripe Checkout Session has not been persisted for this order yet.');
            }
            if ($expectedSessionId !== $stripeSessionId
                || ($order->stripe_payment_intent_id && $order->stripe_payment_intent_id !== $paymentIntentId)
                || $currency !== 'mad' || $amount !== (int) round((float) $order->total_amount * 100)) {
                return ['status' => 'mismatch'];
            }

            /*
             * Idempotency
             */
            if (in_array($order->payment_status, [PaymentStatus::PAID, PaymentStatus::REFUNDED], true)) {
                return ['status' => 'already_paid'];
            }

            $order->update(['stripe_payment_intent_id' => $paymentIntentId]);
            if ($order->status === OrderStatus::CANCELLED) {
                return ['status' => 'stock_failed'];
            }

            /*
             * Stock Decrement
             */
            $stockResult = $this->stockService->decreaseForOrder($order);

            if (!$stockResult->success) {
                return ['status' => 'stock_failed'];
            }

            /*
             * Mark Paid
             */
            $digitalOnly = $order->items->isNotEmpty() && $order->items->every(fn ($item) => $item->isDigital());
            $order->update([
                'status' => $digitalOnly ? OrderStatus::DELIVERED : OrderStatus::PAID,
                'payment_status' => PaymentStatus::PAID,
                'delivered_at' => $digitalOnly ? now() : $order->delivered_at,
            ]);

            return ['status' => 'paid', 'order' => $order->fresh()];
        });

        if (($result['status'] ?? null) === 'paid' && isset($result['order'])) {
            try {
                event(new PaymentSuccessful($result['order']));
            } catch (\Throwable $exception) {
                report($exception);
            }
        }

        /*
         * Refund OUTSIDE DB transaction
         */
        if (isset($result['status']) && $result['status'] === 'stock_failed') {
            $this->refundService->refundOrder($orderId);
            $this->markFailed($orderId);
        }
    }

    public function markFailed(int $orderId, ?string $sessionId = null): void
    {
        DB::transaction(function () use ($orderId, $sessionId) {
            $order = Order::lockForUpdate()->find($orderId);

            if (!$order || $order->payment_method !== 'stripe'
                || ($sessionId !== null && ($order->stripe_session_id ?? $order->transaction_id) !== $sessionId)) {
                return;
            }

            /*
             * Never overwrite PAID
             */
            if ($order->payment_status !== PaymentStatus::PENDING) {
                return;
            }

            $order->update([
                'payment_status' => PaymentStatus::FAILED,
                'status' => OrderStatus::CANCELLED,
            ]);

            event(new PaymentFailed($order));
        });
    }

    public function markRefunded(string $paymentIntentId, int $amount, string $currency): void
    {
        DB::transaction(function () use ($paymentIntentId, $amount, $currency): void {
            $order = Order::where('payment_method', 'stripe')
                ->where('stripe_payment_intent_id', $paymentIntentId)->lockForUpdate()->first();
            if ($order && $currency === 'mad' && $amount >= (int) round((float) $order->total_amount * 100)) {
                $order->update(['payment_status' => PaymentStatus::REFUNDED]);
            }
        });
    }
}

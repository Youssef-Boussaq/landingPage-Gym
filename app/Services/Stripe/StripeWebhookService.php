<?php

namespace App\Services\Stripe;

use App\Models\StripeWebhookEvent;
use App\Services\Orders\OrderPaymentService;
use Illuminate\Support\Facades\Log;

class StripeWebhookService
{
    public function __construct(
        private OrderPaymentService $paymentService
    ) {}

    public function process(int $webhookEventId): void
    {
        $webhookEvent = StripeWebhookEvent::find($webhookEventId);

        if (!$webhookEvent) {
            return;
        }

        if ($webhookEvent->wasAlreadyProcessed()) {
            return;
        }

        try {
            $webhookEvent->update([
                'status' => 'processing',
                'attempts' => $webhookEvent->attempts + 1,
            ]);

            $payload = json_decode($webhookEvent->payload ?? '{}', true);

            Log::info('Processing Stripe webhook', [
                'event_id' => $webhookEvent->stripe_event_id,
                'event_type' => $webhookEvent->event_type,
            ]);

            match ($webhookEvent->event_type) {
                'checkout.session.completed', 'checkout.session.async_payment_succeeded' => $this->checkoutCompleted($payload),
                'checkout.session.async_payment_failed', 'checkout.session.expired' => $this->paymentFailed($payload),
                'charge.refunded' => $this->chargeRefunded($payload),
                default => null,
            };

            $webhookEvent->update([
                'status' => 'processed',
                'processed_at' => now(),
            ]);

        } catch (\Throwable $e) {
            $webhookEvent->update([
                'status' => 'failed',
                'failed_at' => now(),
                'last_error' => $e->getMessage(),
            ]);

            Log::error('Webhook processing failed', [
                'event_id' => $webhookEvent->stripe_event_id,
                'error' => $e->getMessage(),
            ]);
            
            throw $e;
        }
    }

    private function checkoutCompleted(array $session): void
    {
        $orderId = data_get($session, 'metadata.order_id');
        $sessionId = $session['id'] ?? null;
        $paymentIntent = $session['payment_intent'] ?? null;
        $amount = $session['amount_total'] ?? null;
        $currency = $session['currency'] ?? null;

        if ($orderId && data_get($session, 'payment_status') === 'paid'
            && is_string($sessionId) && is_string($paymentIntent) && is_int($amount) && is_string($currency)) {
            $this->paymentService->markPaid(
                (int) $orderId,
                $sessionId,
                $paymentIntent,
                $amount,
                $currency,
            );
        }
    }

    private function paymentFailed(array $session): void
    {
        $orderId = data_get($session, 'metadata.order_id');

        if ($orderId && is_string($session['id'] ?? null)) {
            $this->paymentService->markFailed((int) $orderId, $session['id']);
        }
    }

    private function chargeRefunded(array $charge): void
    {
        if (($charge['refunded'] ?? false) === true && is_string($charge['payment_intent'] ?? null)
            && is_int($charge['amount_refunded'] ?? null) && is_string($charge['currency'] ?? null)) {
            $this->paymentService->markRefunded($charge['payment_intent'], $charge['amount_refunded'], $charge['currency']);
        }
    }
}

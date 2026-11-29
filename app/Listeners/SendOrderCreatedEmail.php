<?php

namespace App\Listeners;

use App\Enums\PaymentStatus;
use App\Events\OrderCreated;
use App\Support\OrderMailer;
use Illuminate\Contracts\Queue\ShouldQueue;

class SendOrderCreatedEmail implements ShouldQueue
{
    public function handle(OrderCreated $event): void
    {
        // Stripe orders are confirmed via SendPaymentSuccessfulEmail once payment completes.
        if (
            $event->order->payment_method === 'stripe'
            && $event->order->payment_status === PaymentStatus::PENDING
        ) {
            return;
        }

        OrderMailer::send(
            $event->order,
            'emails.orders.created',
            "Nouvelle commande {$event->order->order_number}"
        );
    }
}

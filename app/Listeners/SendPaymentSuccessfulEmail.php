<?php

namespace App\Listeners;

use App\Events\PaymentSuccessful;
use App\Support\OrderMailer;
use Illuminate\Contracts\Queue\ShouldQueue;

class SendPaymentSuccessfulEmail implements ShouldQueue
{
    public function handle(PaymentSuccessful $event): void
    {
        $hasDigital = $event->order->items()
            ->whereNotNull('digital_deliverable_id')
            ->exists();

        $customerSubject = $hasDigital
            ? "Confirmation d’achat & téléchargement — {$event->order->order_number}"
            : "Paiement confirmé {$event->order->order_number}";

        OrderMailer::send(
            $event->order,
            'emails.orders.payment-successful',
            $customerSubject,
            "Paiement confirmé {$event->order->order_number}"
        );
    }
}

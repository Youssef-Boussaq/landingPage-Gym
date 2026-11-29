<?php

namespace App\Support;

use App\Mail\OrderCreatedMail;
use App\Mail\OrderEventMail;
use App\Models\Order;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;

class OrderMailer
{
    public static function send(
        Order $order,
        string $view,
        string $customerSubject,
        ?string $adminSubject = null
    ): void {
        $customerEmail = $order->customer_email;

        if ($customerEmail) {
            self::dispatchSafely($customerEmail, fn () => $view === 'emails.orders.created'
                ? new OrderCreatedMail($order)
                : new OrderEventMail($order, $view, $customerSubject, customerMessage: true),
                $order,
                $view,
                'customer',
            );
        }

        $adminSubject ??= $customerSubject;

        foreach (AdminMailRecipients::emails() as $email) {
            if ($customerEmail && strcasecmp($email, $customerEmail) === 0) {
                continue;
            }

            self::dispatchSafely($email, fn () => $view === 'emails.orders.created'
                ? new OrderCreatedMail($order)
                : new OrderEventMail($order, $view, $adminSubject),
                $order,
                $view,
                'admin',
            );
        }
    }

    private static function dispatchSafely(
        string $recipient,
        callable $mailableFactory,
        Order $order,
        string $view,
        string $audience,
    ): void {
        try {
            Mail::to($recipient)->send($mailableFactory());
        } catch (\Throwable $exception) {
            report($exception);
            Log::warning('[MAILER] Failed to send order email without interrupting checkout/order flow', [
                'order_id' => $order->id,
                'order_number' => $order->order_number,
                'view' => $view,
                'audience' => $audience,
                'recipient' => $recipient,
                'error' => $exception->getMessage(),
            ]);
        }
    }
}

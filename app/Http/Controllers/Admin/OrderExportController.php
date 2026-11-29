<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Support\AdminOrderPresenter;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Symfony\Component\HttpFoundation\StreamedResponse;

class OrderExportController extends Controller
{
    public function __invoke(Request $request): StreamedResponse
    {
        $period = $request->validate(['period' => ['required', Rule::in(['7', '15', '30', 'all'])]])['period'];
        $orders = Order::query()->with('items.product:id,title');
        $filename = 'fit-youness-export-complet.csv';

        if ($period !== 'all') {
            $today = now(config('app.timezone'))->startOfDay();
            $orders->where('created_at', '>=', $today->copy()->subDays((int) $period - 1))
                ->where('created_at', '<', $today->copy()->addDay());
            $filename = "fit-youness-export-$period-jours.csv";
        }

        return response()->streamDownload(function () use ($orders): void {
            $stream = fopen('php://output', 'wb');
            fwrite($stream, "\xEF\xBB\xBF");
            fputcsv($stream, [
                'Référence', 'Client', 'Adresse e-mail', 'Produits et quantités', 'Mode de paiement',
                'Statut du paiement', 'Statut de la commande', 'Livraison (MAD)', 'Total (MAD)', 'Date de création',
            ], ';', '"', '');

            foreach ($orders->lazyById(250) as $order) {
                $products = $order->items->map(fn ($item) =>
                    ($item->product?->title ?? "Produit #{$item->product_id}")." × {$item->quantity}"
                )->implode(' | ');

                fputcsv($stream, array_map(self::safeCell(...), [
                    $order->order_number,
                    $order->customer_name,
                    $order->customer_email,
                    $products,
                    match ($order->payment_method) {
                        'stripe' => 'Carte bancaire',
                        'cash' => 'Paiement à la livraison',
                        default => $order->payment_method,
                    },
                    AdminOrderPresenter::getPaymentStatusLabel($order->payment_status?->value),
                    AdminOrderPresenter::getStatusLabel($order->status?->value),
                    $order->shipping_fee,
                    $order->total_amount,
                    $order->created_at?->format('Y-m-d H:i:s'),
                ]), ';', '"', '');
            }

            fclose($stream);
        }, $filename, ['Content-Type' => 'text/csv; charset=UTF-8', 'Cache-Control' => 'private, no-store']);
    }

    private static function safeCell(?string $value): string
    {
        $value ??= '';

        return preg_match('/^(?:[\t\r\n]|[\p{Z}\s\x{FEFF}]*[=+@-])/u', $value) ? "'".$value : $value;
    }
}

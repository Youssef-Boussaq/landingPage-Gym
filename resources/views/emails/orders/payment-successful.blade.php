@extends('emails.orders.layout')

@php
    $order->loadMissing('items.product', 'items.digitalDeliverable');
    $digitalItems = $order->items->filter(fn ($item) => $item->isDigital());
    $hasDigital = $digitalItems->isNotEmpty();
    $isDigitalOnly = $order->items->isNotEmpty() && $digitalItems->count() === $order->items->count();
@endphp

@section('title', $hasDigital ? 'Votre achat Fit Youness est prêt' : 'Paiement réussi')
@section('heading', $hasDigital ? 'Votre achat est prêt à télécharger !' : 'Paiement réussi')

@section('content')
    <p style="margin: 0 0 14px;">Bonjour <strong>{{ $order->customer_name }}</strong>,</p>

    @if ($hasDigital)
        <p style="margin: 0 0 18px;">
            Merci pour votre achat sur <strong>Fit Youness</strong> ! Le paiement de votre commande
            <strong>{{ $order->order_number }}</strong> a bien été confirmé.
        </p>
    @else
        <p style="margin: 0 0 18px;">
            Le paiement de votre commande <strong>{{ $order->order_number }}</strong> a été confirmé.
        </p>
    @endif

    <table width="100%" cellpadding="0" cellspacing="0" style="margin: 0 0 20px; border: 1px solid #e2e8f0; border-radius: 14px; background: #f8fafc;">
        <tr>
            <td style="padding: 16px 18px;">
                <p style="margin: 0 0 10px; font-size: 11px; font-weight: 700; letter-spacing: 0.14em; text-transform: uppercase; color: #64748b;">
                    Produits achetés
                </p>
                @foreach ($order->items as $item)
                    <div style="padding: 8px 0; border-top: 1px solid #e2e8f0;">
                        <strong style="color: #0f172a;">{{ $item->product?->title ?? 'Produit Fit Youness' }}</strong>
                        <span style="color: #64748b;"> × {{ $item->quantity }}</span>
                        @if ($item->isDigital())
                            @php
                                $ext = $item->digitalDeliverable
                                    ? strtoupper(pathinfo($item->digitalDeliverable->original_name, PATHINFO_EXTENSION))
                                    : 'DIGITAL';
                            @endphp
                            <span style="display: inline-block; margin-left: 6px; padding: 2px 8px; border-radius: 999px; background: #0b0c0e; color: #9de500; font-size: 10px; font-weight: 700; text-transform: uppercase;">
                                {{ $ext }}
                            </span>
                        @endif
                        <div style="margin-top: 2px; font-size: 13px; color: #475569;">
                            {{ number_format((float) $item->unit_price * $item->quantity, 2) }} MAD
                        </div>
                    </div>
                @endforeach
                <div style="margin-top: 10px; padding-top: 10px; border-top: 2px solid #cbd5e1; font-size: 15px; font-weight: 800; color: #0b0c0e;">
                    Total payé : {{ number_format((float) $order->total_amount, 2) }} MAD
                </div>
            </td>
        </tr>
    </table>

    @if (($customerMessage ?? false) && $hasDigital && $order->allowsDigitalDownloads())
        @php
            $orderUrl = $order->user_id === null
                ? \Illuminate\Support\Facades\URL::temporarySignedRoute('orders.guest-access', now()->addDays(7), ['order' => $order])
                : route('orders.show', $order);
        @endphp

        <div style="margin: 0 0 20px; padding: 16px 18px; border-radius: 14px; background: #f1f8e4; border: 1px solid #c5e878;">
            <p style="margin: 0 0 8px; font-size: 14px; font-weight: 700; color: #1a2e05;">
                Accès numérique immédiat ({{ $isDigitalOnly ? 'aucune livraison physique requise' : 'fichiers disponibles' }})
            </p>
            <p style="margin: 0; font-size: 13px; color: #365314;">
                Vos fichiers PDF / numériques sont joints directement à cet e-mail. Vous pouvez également les télécharger en ligne à tout moment via le bouton ci-dessous :
            </p>
        </div>

        <p style="margin: 0 0 18px; text-align: center;">
            <a href="{{ $orderUrl }}"
               style="display: inline-block; padding: 13px 26px; border-radius: 12px; background: #9de500; color: #0b0c0e; font-size: 14px; font-weight: 800; text-decoration: none;">
                Télécharger mon produit maintenant
            </a>
        </p>

        @if ($order->user_id !== null)
            @foreach ($digitalItems as $item)
                @if ($item->digitalDeliverable)
                    @php
                        $directUrl = \Illuminate\Support\Facades\URL::temporarySignedRoute(
                            'orders.download',
                            now()->addMinutes(30),
                            ['order' => $order, 'item' => $item]
                        );
                    @endphp
                    <p style="margin: 0 0 8px; text-align: center; font-size: 13px;">
                        Lien direct ({{ $item->product?->title ?? $item->digitalDeliverable->original_name }}) :
                        <a href="{{ $directUrl }}" style="color: #0f172a; font-weight: 700;">Télécharger le fichier</a>
                    </p>
                @endif
            @endforeach
        @endif
    @elseif ($customerMessage ?? false)
        @php
            $orderUrl = $order->user_id === null && $hasDigital
                ? \Illuminate\Support\Facades\URL::temporarySignedRoute('orders.guest-access', now()->addDays(7), ['order' => $order])
                : route('orders.show', $order);
        @endphp
        <p style="margin: 18px 0 0;">
            <a href="{{ $orderUrl }}"
               style="display: inline-block; padding: 12px 22px; border-radius: 12px; background: #0b0c0e; color: #9de500; font-size: 14px; font-weight: 700; text-decoration: none;">
                Consulter votre commande
            </a>
        </p>
    @endif
@endsection

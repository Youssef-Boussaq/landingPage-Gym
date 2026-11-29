@extends('emails.orders.layout')

@section('title', 'Nouvelle commande')
@section('heading', 'Commande enregistrée')

@section('content')
    <p style="margin: 0 0 14px;">Bonjour <strong>{{ $order->customer_name }}</strong>,</p>
    <p style="margin: 0 0 16px;">
        Votre commande <strong>{{ $order->order_number }}</strong> a bien été créée sur <strong>Fit Youness</strong>.
    </p>

    <div style="margin: 0 0 18px; padding: 14px 16px; border-radius: 12px; background: #f1f8e4; border: 1px solid #c5e878; font-size: 13px; color: #1a2e05;">
        Mode de règlement :
        <strong>{{ $order->payment_method === 'cash' ? 'Paiement à la livraison' : 'Carte bancaire (Stripe)' }}</strong>
    </div>

    @include('emails.orders.partials.summary', ['order' => $order])

    @if ($order->shipping_address)
        <p style="margin: 0 0 16px; font-size: 13px; color: #475569;">
            <strong>Adresse de livraison :</strong> {{ $order->shipping_address }}{{ $order->city ? ", {$order->city}" : '' }}
        </p>
    @endif

    <p style="margin: 18px 0 0; text-align: center;">
        <a href="{{ route('orders.show', $order) }}"
           style="display: inline-block; padding: 12px 24px; border-radius: 12px; background: #0b0c0e; color: #9de500; font-size: 14px; font-weight: 700; text-decoration: none;">
            Suivre ma commande
        </a>
    </p>
@endsection

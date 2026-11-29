@extends('emails.orders.layout')

@section('title', 'Commande expédiée')
@section('heading', 'Votre colis est en route !')

@section('content')
    <p style="margin: 0 0 14px;">Bonjour <strong>{{ $order->customer_name }}</strong>,</p>
    <p style="margin: 0 0 16px;">
        Votre commande <strong>{{ $order->order_number }}</strong> vient d’être expédiée et remise à notre transporteur.
    </p>

    @if ($order->shipping_address)
        <div style="margin: 0 0 18px; padding: 14px 16px; border-radius: 12px; background: #f0f9ff; border: 1px solid #bae6fd; font-size: 13px; color: #0c4a6e;">
            <strong>Livraison prévue à :</strong><br>
            {{ $order->shipping_address }}{{ $order->postal_code ? ", {$order->postal_code}" : '' }}{{ $order->city ? " — {$order->city}" : '' }}
        </div>
    @endif

    @include('emails.orders.partials.summary', ['order' => $order])

    <p style="margin: 18px 0 0; text-align: center;">
        <a href="{{ route('orders.show', $order) }}"
           style="display: inline-block; padding: 12px 24px; border-radius: 12px; background: #0b0c0e; color: #9de500; font-size: 14px; font-weight: 700; text-decoration: none;">
            Suivre l’expédition
        </a>
    </p>
@endsection

@extends('emails.orders.layout')

@section('title', 'Commande annulée')
@section('heading', 'Commande annulée')

@section('content')
    <p style="margin: 0 0 14px;">Bonjour <strong>{{ $order->customer_name }}</strong>,</p>
    <p style="margin: 0 0 16px;">
        Nous vous informons que votre commande <strong>{{ $order->order_number }}</strong> a été annulée.
    </p>

    <div style="margin: 0 0 18px; padding: 14px 16px; border-radius: 12px; background: #fff1f2; border: 1px solid #fecdd3; font-size: 13px; color: #881337;">
        Si vous n’êtes pas à l’origine de cette annulation ou si vous avez besoin d’assistance, notre équipe reste disponible depuis votre espace client.
    </div>

    @include('emails.orders.partials.summary', ['order' => $order])

    <p style="margin: 18px 0 0; text-align: center;">
        <a href="{{ route('store.index') }}"
           style="display: inline-block; padding: 12px 24px; border-radius: 12px; background: #0b0c0e; color: #9de500; font-size: 14px; font-weight: 700; text-decoration: none;">
            Retourner à la boutique
        </a>
    </p>
@endsection

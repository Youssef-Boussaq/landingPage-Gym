@extends('emails.orders.layout')

@section('title', 'Échec du paiement')
@section('heading', 'Paiement non abouti')

@section('content')
    <p style="margin: 0 0 14px;">Bonjour <strong>{{ $order->customer_name }}</strong>,</p>
    <p style="margin: 0 0 16px;">
        Le paiement de votre commande <strong>{{ $order->order_number }}</strong> n’a pas pu être confirmé.
    </p>

    <div style="margin: 0 0 18px; padding: 14px 16px; border-radius: 12px; background: #fffbeb; border: 1px solid #fde68a; font-size: 13px; color: #78350f;">
        Aucun montant n’a été débité définitivement. Vous pouvez relancer votre commande depuis la boutique en quelques secondes.
    </div>

    @include('emails.orders.partials.summary', ['order' => $order])

    <p style="margin: 18px 0 0; text-align: center;">
        <a href="{{ route('orders.show', $order) }}"
           style="display: inline-block; padding: 12px 24px; border-radius: 12px; background: #9de500; color: #0b0c0e; font-size: 14px; font-weight: 800; text-decoration: none;">
            Consulter ma commande
        </a>
    </p>
@endsection

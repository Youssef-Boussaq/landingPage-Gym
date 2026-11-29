@extends('emails.orders.layout')

@section('title', 'Commande confirmée')
@section('heading', 'Commande confirmée')

@section('content')
    <p style="margin: 0 0 14px;">Bonjour <strong>{{ $order->customer_name }}</strong>,</p>
    <p style="margin: 0 0 16px;">
        Bonne nouvelle ! Votre commande <strong>{{ $order->order_number }}</strong> a été validée par notre équipe.
    </p>

    <div style="margin: 0 0 18px; padding: 14px 16px; border-radius: 12px; background: #f1f8e4; border: 1px solid #c5e878; font-size: 13px; color: #1a2e05;">
        <strong>Statut :</strong> Préparation de votre colis en cours. Vous recevrez un e-mail dès son expédition.
    </div>

    @include('emails.orders.partials.summary', ['order' => $order])

    <p style="margin: 18px 0 0; text-align: center;">
        <a href="{{ route('orders.show', $order) }}"
           style="display: inline-block; padding: 12px 24px; border-radius: 12px; background: #9de500; color: #0b0c0e; font-size: 14px; font-weight: 800; text-decoration: none;">
            Consulter ma commande
        </a>
    </p>
@endsection

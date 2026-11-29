@extends('emails.orders.layout')

@section('title', 'Commande livrée')
@section('heading', 'Commande livrée avec succès')

@section('content')
    <p style="margin: 0 0 14px;">Bonjour <strong>{{ $order->customer_name }}</strong>,</p>
    <p style="margin: 0 0 16px;">
        Votre commande <strong>{{ $order->order_number }}</strong> a été livrée. Nous espérons que vos articles <strong>Fit Youness</strong> vous aideront à atteindre vos objectifs !
    </p>

    @include('emails.orders.partials.summary', ['order' => $order])

    <p style="margin: 18px 0 0; text-align: center;">
        <a href="{{ route('orders.show', $order) }}"
           style="display: inline-block; padding: 12px 24px; border-radius: 12px; background: #9de500; color: #0b0c0e; font-size: 14px; font-weight: 800; text-decoration: none;">
            Voir le récapitulatif
        </a>
    </p>
@endsection

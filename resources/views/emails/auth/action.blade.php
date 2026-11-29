@extends('emails.orders.layout')

@section('title', $title ?? 'Fit Youness')
@section('heading', $heading ?? 'Notification de compte')

@section('content')
    <p style="margin: 0 0 14px;">{{ $greeting ?? 'Bonjour,' }}</p>

    @foreach (($introLines ?? []) as $line)
        <p style="margin: 0 0 14px;">{{ $line }}</p>
    @endforeach

    @isset($actionUrl)
        <p style="margin: 22px 0; text-align: center;">
            <a href="{{ $actionUrl }}"
               style="display: inline-block; padding: 13px 26px; border-radius: 12px; background: #9de500; color: #0b0c0e; font-size: 14px; font-weight: 800; text-decoration: none;">
                {{ $actionText ?? 'Continuer' }}
            </a>
        </p>
    @endisset

    @foreach (($outroLines ?? []) as $line)
        <p style="margin: 0 0 12px; font-size: 13px; color: #475569;">{{ $line }}</p>
    @endforeach

    @isset($actionUrl)
        <div style="margin-top: 20px; padding: 12px 14px; border-radius: 10px; background: #f8fafc; border: 1px solid #e2e8f0; font-size: 11px; color: #64748b; word-break: break-all;">
            Si le bouton ne fonctionne pas, copiez-collez ce lien dans votre navigateur :<br>
            <a href="{{ $actionUrl }}" style="color: #0f172a;">{{ $actionUrl }}</a>
        </div>
    @endisset
@endsection

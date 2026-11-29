<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cookie;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\Response;

class EnsureGuestToken
{
    public function handle(
        Request $request,
        Closure $next
    ): Response {
        if (!$request->cookie('guest_token')) {
            $guestToken = (string) Str::uuid();
            $request->cookies->set('guest_token', $guestToken);
            Cookie::queue(
                Cookie::make(
                    'guest_token',
                    $guestToken,
                    60 * 24 * 30,
                    '/',
                    null,
                    app()->environment('production'),
                    true,
                    false,
                    'lax'
                )
            );
        }

        return $next($request);
    }
}

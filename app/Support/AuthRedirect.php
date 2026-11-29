<?php

namespace App\Support;

use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

final class AuthRedirect
{
    public static function destination(Request $request, array $parameters = []): string
    {
        return route($request->user()?->isAdmin() ? 'admin.dashboard' : 'store.index', $parameters, false);
    }

    public static function intended(Request $request, array $parameters = []): RedirectResponse
    {
        $intended = $request->session()->get('url.intended');
        if (is_string($intended) && !$request->user()?->isAdmin()) {
            $path = trim(rawurldecode((string) parse_url($intended, PHP_URL_PATH)), '/');
            $adminPath = trim(route('admin.dashboard', absolute: false), '/');

            if ($path === $adminPath || str_starts_with($path, $adminPath.'/')) {
                $request->session()->forget('url.intended');
            }
        }

        return redirect()->intended(self::destination($request, $parameters));
    }
}

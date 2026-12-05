<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

/**
 * Sign out a user whose account the super admin deactivated, on their next request
 * (`->middleware('active')`, after `auth:sanctum`).
 */
class EnsureAccountIsActive
{
    /**
     * Message shown to a deactivated account (login refused, session ended).
     */
    public const string MESSAGE = 'Compte désactivé, contactez l’organisateur.';

    /**
     * Handle an incoming request.
     *
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        if ($request->user()?->isDeactivated()) {
            Auth::guard('web')->logout();

            if ($request->hasSession()) {
                $request->session()->invalidate();
                $request->session()->regenerateToken();
            }

            abort(Response::HTTP_UNAUTHORIZED, self::MESSAGE);
        }

        return $next($request);
    }
}

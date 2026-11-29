<?php

namespace App\Http\Middleware;

use App\Enums\UserRole;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Restrict a route to one or more roles: `->middleware('role:super_admin')`.
 * Runs after `auth:sanctum`, so the user is always present here.
 */
class EnsureUserHasRole
{
    /**
     * Handle an incoming request.
     *
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        $allowedRoles = array_map(fn (string $role): UserRole => UserRole::from($role), $roles);

        if (! in_array($request->user()?->role, $allowedRoles, true)) {
            abort(Response::HTTP_FORBIDDEN, in_array(UserRole::SuperAdmin, $allowedRoles, true) && count($allowedRoles) === 1
                ? 'Cette action est réservée au super administrateur.'
                : "Vous n'avez pas accès à cette action.");
        }

        return $next($request);
    }
}

<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Middleware\EnsureAccountIsActive;
use App\Http\Requests\Auth\LoginRequest;
use App\Http\Resources\UserResource;
use App\Models\User;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpFoundation\Response;

class LoginController extends Controller
{
    /**
     * Sign the user in with the session guard (Sanctum SPA) and return them.
     * A deactivated account gets a 403, only once the password is known to be right
     * (a wrong password never tells whether the account exists).
     */
    public function __invoke(LoginRequest $request): UserResource
    {
        $credentials = $request->safe()->only(['email', 'password']);
        $guard = Auth::guard('web');

        if (! $guard->validate($credentials)) {
            throw ValidationException::withMessages(['email' => __('auth.failed')]);
        }

        /** @var User $user */
        $user = $guard->getLastAttempted();

        abort_if($user->isDeactivated(), Response::HTTP_FORBIDDEN, EnsureAccountIsActive::MESSAGE);

        $guard->login($user, $request->boolean('remember'));
        $request->session()->regenerate();

        return UserResource::make($request->user()->load('club'));
    }
}

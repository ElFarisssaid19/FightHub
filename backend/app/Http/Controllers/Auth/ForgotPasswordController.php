<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\ForgotPasswordRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Password;

class ForgotPasswordController extends Controller
{
    /**
     * Send a reset link if the account exists. The response is identical either way
     * (and when the broker throttles), so it never reveals whether an e-mail is registered.
     */
    public function __invoke(ForgotPasswordRequest $request): JsonResponse
    {
        Password::sendResetLink($request->safe()->only(['email']));

        return response()->json([
            'message' => 'Si un compte existe avec cette adresse, un lien de réinitialisation vient d’y être envoyé.',
        ]);
    }
}

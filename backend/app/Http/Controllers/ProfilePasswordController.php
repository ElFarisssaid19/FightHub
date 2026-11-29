<?php

namespace App\Http\Controllers;

use App\Http\Requests\UpdatePasswordRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Str;

class ProfilePasswordController extends Controller
{
    /**
     * Change the signed-in user's password after checking the current one.
     * The "remember me" token rotates, so other remembered devices are signed out.
     */
    public function update(UpdatePasswordRequest $request): JsonResponse
    {
        $user = $request->user();
        $user->forceFill(['password' => $request->validated('password')])->setRememberToken(Str::random(60));
        $user->save();

        $request->session()->regenerate();

        return response()->json(['message' => 'Votre mot de passe a été modifié.']);
    }
}

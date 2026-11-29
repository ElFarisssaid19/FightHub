<?php

namespace App\Http\Controllers;

use App\Http\Requests\UpdateProfileRequest;
use App\Http\Resources\UserResource;

class ProfileController extends Controller
{
    /**
     * Update the signed-in user's name, e-mail and phone (never the role or the club).
     */
    public function update(UpdateProfileRequest $request): UserResource
    {
        $user = $request->user();
        $user->update($request->safe()->only(['name', 'email', 'phone']));

        return UserResource::make($user->load('club'));
    }
}

<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use App\Models\User;
use Symfony\Component\HttpFoundation\Response;

class ReactivateCoachController extends Controller
{
    /**
     * Let a deactivated coach sign in again.
     */
    public function __invoke(User $user): UserResource
    {
        abort_unless($user->isCoach(), Response::HTTP_NOT_FOUND);
        abort_unless($user->isDeactivated(), Response::HTTP_CONFLICT, 'Ce compte est déjà actif.');

        $user->reactivate();

        return UserResource::make($user->load('club:id,name,slug,city'));
    }
}

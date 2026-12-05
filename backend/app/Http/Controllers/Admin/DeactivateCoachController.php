<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use App\Models\User;
use Symfony\Component\HttpFoundation\Response;

class DeactivateCoachController extends Controller
{
    /**
     * Deactivate a coach: login refused, open sessions ended at once.
     */
    public function __invoke(User $user): UserResource
    {
        abort_unless($user->isCoach(), Response::HTTP_NOT_FOUND);
        abort_if($user->isDeactivated(), Response::HTTP_CONFLICT, 'Ce compte est déjà désactivé.');

        $user->deactivate();

        return UserResource::make($user->load('club:id,name,slug,city'));
    }
}

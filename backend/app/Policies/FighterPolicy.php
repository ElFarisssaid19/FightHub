<?php

namespace App\Policies;

use App\Models\Fighter;
use App\Models\User;
use Illuminate\Auth\Access\Response;

/**
 * The super admin manages every fighter; a coach manages the fighters of their own
 * club only. A fighter of another club is reported as missing (404) to a coach, so
 * its existence is never revealed.
 */
class FighterPolicy
{
    /**
     * Determine whether the user can list fighters (the list is scoped by role).
     */
    public function viewAny(User $user): bool
    {
        return $user->isSuperAdmin() || ($user->isCoach() && $user->club_id !== null);
    }

    /**
     * Determine whether the user can view the fighter.
     */
    public function view(User $user, Fighter $fighter): Response
    {
        return $this->manages($user, $fighter);
    }

    /**
     * Determine whether the user can create fighters.
     */
    public function create(User $user): bool
    {
        return $this->viewAny($user);
    }

    /**
     * Determine whether the user can update the fighter (and its photo).
     */
    public function update(User $user, Fighter $fighter): Response
    {
        return $this->manages($user, $fighter);
    }

    /**
     * Determine whether the user can archive the fighter.
     */
    public function delete(User $user, Fighter $fighter): Response
    {
        return $this->manages($user, $fighter);
    }

    /**
     * Determine whether the user can restore the archived fighter.
     */
    public function restore(User $user, Fighter $fighter): Response
    {
        return $this->manages($user, $fighter);
    }

    /**
     * Super admin: every fighter. Coach: the fighters of their club, others are a 404.
     */
    private function manages(User $user, Fighter $fighter): Response
    {
        if ($user->isSuperAdmin()) {
            return Response::allow();
        }

        return $user->isCoach() && $user->club_id !== null && $user->club_id === $fighter->club_id
            ? Response::allow()
            : Response::denyAsNotFound();
    }
}

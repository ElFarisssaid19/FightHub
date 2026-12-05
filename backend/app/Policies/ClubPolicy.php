<?php

namespace App\Policies;

use App\Models\Club;
use App\Models\User;

/**
 * Clubs are managed by the super admin. A coach may only change the phone number and
 * the logo of their own club.
 */
class ClubPolicy
{
    /**
     * Determine whether the user can list every club.
     */
    public function viewAny(User $user): bool
    {
        return $user->isSuperAdmin();
    }

    /**
     * Determine whether the user can view the club.
     */
    public function view(User $user, Club $club): bool
    {
        return $user->isSuperAdmin() || $this->isCoachOf($user, $club);
    }

    /**
     * Determine whether the user can create clubs.
     */
    public function create(User $user): bool
    {
        return $user->isSuperAdmin();
    }

    /**
     * Determine whether the user can change every detail of the club (name, city...).
     */
    public function update(User $user, Club $club): bool
    {
        return $user->isSuperAdmin();
    }

    /**
     * Determine whether the user can change the phone number and the logo of the club.
     */
    public function updateContact(User $user, Club $club): bool
    {
        return $user->isSuperAdmin() || $this->isCoachOf($user, $club);
    }

    /**
     * Determine whether the user can delete the club.
     */
    public function delete(User $user, Club $club): bool
    {
        return $user->isSuperAdmin();
    }

    private function isCoachOf(User $user, Club $club): bool
    {
        return $user->isCoach() && $user->club_id === $club->id;
    }
}

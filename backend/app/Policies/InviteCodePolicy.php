<?php

namespace App\Policies;

use App\Models\InviteCode;
use App\Models\User;

/**
 * Invite codes are managed by the super admin only.
 */
class InviteCodePolicy
{
    /**
     * Determine whether the user can list invite codes.
     */
    public function viewAny(User $user): bool
    {
        return $user->isSuperAdmin();
    }

    /**
     * Determine whether the user can generate invite codes.
     */
    public function create(User $user): bool
    {
        return $user->isSuperAdmin();
    }

    /**
     * Determine whether the user can revoke the invite code.
     */
    public function revoke(User $user, InviteCode $inviteCode): bool
    {
        return $user->isSuperAdmin();
    }
}

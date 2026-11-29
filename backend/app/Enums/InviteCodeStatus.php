<?php

namespace App\Enums;

use App\Enums\Concerns\HasOptions;

/**
 * Computed state of an invite code (not stored: derived from used_at, revoked_at and expires_at).
 *
 * Precedence: used, then revoked, then expired, otherwise usable.
 */
enum InviteCodeStatus: string
{
    use HasOptions;

    case Usable = 'usable';
    case Used = 'used';
    case Expired = 'expired';
    case Revoked = 'revoked';

    /**
     * Get the French label shown in the UI.
     */
    public function label(): string
    {
        return match ($this) {
            self::Usable => 'Disponible',
            self::Used => 'Utilisé',
            self::Expired => 'Expiré',
            self::Revoked => 'Révoqué',
        };
    }
}

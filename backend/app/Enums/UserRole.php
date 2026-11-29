<?php

namespace App\Enums;

use App\Enums\Concerns\HasOptions;

/**
 * Role of an application user.
 */
enum UserRole: string
{
    use HasOptions;

    case SuperAdmin = 'super_admin';
    case Coach = 'coach';

    /**
     * Get the French label shown in the UI.
     */
    public function label(): string
    {
        return match ($this) {
            self::SuperAdmin => 'Super administrateur',
            self::Coach => 'Coach',
        };
    }
}

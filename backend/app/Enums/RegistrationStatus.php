<?php

namespace App\Enums;

use App\Enums\Concerns\HasOptions;

/**
 * Status of a fighter's registration to a tournament.
 */
enum RegistrationStatus: string
{
    use HasOptions;

    case Registered = 'registered';
    case WeighedIn = 'weighed_in';
    case Withdrawn = 'withdrawn';
    case Disqualified = 'disqualified';

    /**
     * Get the French label shown in the UI.
     */
    public function label(): string
    {
        return match ($this) {
            self::Registered => 'Inscrit',
            self::WeighedIn => 'Pesé',
            self::Withdrawn => 'Forfait',
            self::Disqualified => 'Disqualifié',
        };
    }
}

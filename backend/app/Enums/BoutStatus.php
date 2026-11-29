<?php

namespace App\Enums;

use App\Enums\Concerns\HasOptions;

/**
 * Status of a bout in a bracket.
 */
enum BoutStatus: string
{
    use HasOptions;

    case Pending = 'pending';
    case Completed = 'completed';
    case Bye = 'bye';

    /**
     * Get the French label shown in the UI.
     */
    public function label(): string
    {
        return match ($this) {
            self::Pending => 'À disputer',
            self::Completed => 'Terminé',
            self::Bye => 'Exempt',
        };
    }
}

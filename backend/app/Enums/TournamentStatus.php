<?php

namespace App\Enums;

use App\Enums\Concerns\HasOptions;

/**
 * Lifecycle of a tournament, in chronological order.
 */
enum TournamentStatus: string
{
    use HasOptions;

    case Draft = 'draft';
    case RegistrationOpen = 'registration_open';
    case RegistrationClosed = 'registration_closed';
    case WeighIn = 'weigh_in';
    case Drawn = 'drawn';
    case InProgress = 'in_progress';
    case Completed = 'completed';

    /**
     * Get the French label shown in the UI.
     */
    public function label(): string
    {
        return match ($this) {
            self::Draft => 'Brouillon',
            self::RegistrationOpen => 'Inscriptions ouvertes',
            self::RegistrationClosed => 'Inscriptions clôturées',
            self::WeighIn => 'Pesée',
            self::Drawn => 'Tirage effectué',
            self::InProgress => 'En cours',
            self::Completed => 'Terminé',
        };
    }
}

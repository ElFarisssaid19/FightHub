<?php

namespace App\Enums;

use App\Enums\Concerns\HasOptions;

/**
 * How a bout was won.
 */
enum BoutMethod: string
{
    use HasOptions;

    case Decision = 'decision';
    case Ko = 'ko';
    case Tko = 'tko';
    case Walkover = 'walkover';
    case Disqualification = 'disqualification';

    /**
     * Get the French label shown in the UI.
     */
    public function label(): string
    {
        return match ($this) {
            self::Decision => 'Décision',
            self::Ko => 'KO',
            self::Tko => 'KO technique',
            self::Walkover => 'Forfait',
            self::Disqualification => 'Disqualification',
        };
    }
}

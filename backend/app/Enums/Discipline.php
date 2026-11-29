<?php

namespace App\Enums;

use App\Enums\Concerns\HasOptions;

/**
 * Combat sport discipline of a tournament.
 */
enum Discipline: string
{
    use HasOptions;

    case Kickboxing = 'kickboxing';
    case K1 = 'k1';
    case MuayThai = 'muay_thai';
    case Boxing = 'boxing';
    case Mma = 'mma';

    /**
     * Get the French label shown in the UI.
     */
    public function label(): string
    {
        return match ($this) {
            self::Kickboxing => 'Kickboxing',
            self::K1 => 'K-1',
            self::MuayThai => 'Muay-thaï',
            self::Boxing => 'Boxe anglaise',
            self::Mma => 'MMA',
        };
    }
}

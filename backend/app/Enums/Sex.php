<?php

namespace App\Enums;

use App\Enums\Concerns\HasOptions;

/**
 * Sex of a fighter, also used to split categories.
 */
enum Sex: string
{
    use HasOptions;

    case Male = 'male';
    case Female = 'female';

    /**
     * Get the French label shown in the UI.
     */
    public function label(): string
    {
        return match ($this) {
            self::Male => 'Masculin',
            self::Female => 'Féminin',
        };
    }
}

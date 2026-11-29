<?php

namespace App\Enums;

use App\Enums\Concerns\HasOptions;

/**
 * Corner of a fighter in a bout.
 */
enum Corner: string
{
    use HasOptions;

    case Red = 'red';
    case Blue = 'blue';

    /**
     * Get the French label shown in the UI.
     */
    public function label(): string
    {
        return match ($this) {
            self::Red => 'Rouge',
            self::Blue => 'Bleu',
        };
    }
}

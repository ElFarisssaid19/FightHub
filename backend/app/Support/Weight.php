<?php

namespace App\Support;

/**
 * Exact helpers for weights in kg (stored as decimal(5,2), never as floats).
 */
class Weight
{
    /**
     * Convert a weight in kg to an integer number of hundredths of a kg (60.5 => 6050),
     * so comparisons are exact.
     */
    public static function toHundredths(string|int|float $kilograms): int
    {
        return (int) round(((float) $kilograms) * 100);
    }

    /**
     * Format a weight the French way, without useless decimals (60.00 => "60", 63.50 => "63,5").
     */
    public static function format(string|int|float $kilograms): string
    {
        $formatted = number_format(self::toHundredths($kilograms) / 100, 2, ',', '');

        return rtrim(rtrim($formatted, '0'), ',');
    }
}

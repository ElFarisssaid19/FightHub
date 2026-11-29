<?php

namespace App\Enums\Concerns;

/**
 * Builds select options from a string-backed enum that defines a French label().
 */
trait HasOptions
{
    /**
     * Get the enum cases as select options, in declaration order.
     *
     * @return list<array{value: string, label: string}>
     */
    public static function options(): array
    {
        return array_map(
            fn (self $case): array => ['value' => $case->value, 'label' => $case->label()],
            self::cases(),
        );
    }
}

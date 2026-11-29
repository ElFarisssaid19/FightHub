<?php

namespace App\Models\Concerns;

use Illuminate\Support\Str;

/**
 * Generates a slug that is unique in the model's table ("club-atlas", "club-atlas-2"...).
 */
trait HasUniqueSlug
{
    /**
     * Build a unique slug from the given value.
     */
    public static function uniqueSlug(string $value, ?int $ignoreId = null): string
    {
        $base = Str::slug($value) ?: 'item';
        $slug = $base;
        $suffix = 2;

        while (static::query()
            ->where('slug', $slug)
            ->when($ignoreId, fn ($query) => $query->whereKeyNot($ignoreId))
            ->exists()) {
            $slug = "{$base}-{$suffix}";
            $suffix++;
        }

        return $slug;
    }
}

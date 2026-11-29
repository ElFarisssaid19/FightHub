<?php

namespace App\Support;

use App\Enums\Sex;
use InvalidArgumentException;

/**
 * Turns the category presets of config/fighthub.php into category rows.
 *
 * Presets are editable defaults, not official federation rules.
 */
class CategoryPresets
{
    /**
     * Key of the default preset.
     */
    public function defaultKey(): string
    {
        return config('fighthub.category_presets.default');
    }

    /**
     * Available presets, for a select.
     *
     * @return list<array{value: string, label: string}>
     */
    public function options(): array
    {
        $options = [];

        foreach (config('fighthub.category_presets.presets', []) as $key => $preset) {
            $options[] = ['value' => $key, 'label' => $preset['label']];
        }

        return $options;
    }

    /**
     * Raw definition of a preset.
     *
     * @return array{label: string, open_class: bool, age_groups: array<string, array{label: string, age_min: int, age_max: int, weights: array<string, list<int|float>>}>}
     */
    public function get(?string $key = null): array
    {
        $key ??= $this->defaultKey();
        $preset = config("fighthub.category_presets.presets.{$key}");

        if (! is_array($preset)) {
            throw new InvalidArgumentException("Préréglage de catégories inconnu : {$key}.");
        }

        return $preset;
    }

    /**
     * Category rows for a preset, ready to be created on a tournament
     * (`$tournament->categories()->createMany($rows)`).
     *
     * Rows are ordered by age group, then sex (male first), then weight, and numbered
     * with sort_order 1, 2, 3...
     *
     * @param  list<string>|null  $ageGroups  keys of the age groups to keep (all when null)
     * @param  list<Sex>|null  $sexes  sexes to keep (all when null)
     * @return list<array{name: string, sex: string, age_min: int, age_max: int, weight_min: string|null, weight_max: string|null, sort_order: int}>
     */
    public function rows(?string $key = null, ?array $ageGroups = null, ?array $sexes = null): array
    {
        $preset = $this->get($key);
        $sexes ??= Sex::cases();
        $rows = [];
        $sortOrder = 1;

        foreach ($preset['age_groups'] as $groupKey => $group) {
            if ($ageGroups !== null && ! in_array($groupKey, $ageGroups, true)) {
                continue;
            }

            foreach (Sex::cases() as $sex) {
                if (! in_array($sex, $sexes, true)) {
                    continue;
                }

                $previousLimit = null;

                foreach ($group['weights'][$sex->value] ?? [] as $limit) {
                    $rows[] = $this->row($group, $sex, $previousLimit, $limit, $sortOrder++);
                    $previousLimit = $limit;
                }

                if (($preset['open_class'] ?? true) && $previousLimit !== null) {
                    $rows[] = $this->row($group, $sex, $previousLimit, null, $sortOrder++);
                }
            }
        }

        return $rows;
    }

    /**
     * Build one category row.
     *
     * @param  array{label: string, age_min: int, age_max: int}  $group
     * @return array{name: string, sex: string, age_min: int, age_max: int, weight_min: string|null, weight_max: string|null, sort_order: int}
     */
    private function row(array $group, Sex $sex, int|float|null $weightMin, int|float|null $weightMax, int $sortOrder): array
    {
        $weightLabel = $weightMax !== null
            ? '-'.Weight::format($weightMax).' kg'
            : '+'.Weight::format($weightMin).' kg';

        return [
            'name' => "{$group['label']} {$sex->label()} {$weightLabel}",
            'sex' => $sex->value,
            'age_min' => $group['age_min'],
            'age_max' => $group['age_max'],
            'weight_min' => $weightMin === null ? null : number_format($weightMin, 2, '.', ''),
            'weight_max' => $weightMax === null ? null : number_format($weightMax, 2, '.', ''),
            'sort_order' => $sortOrder,
        ];
    }
}

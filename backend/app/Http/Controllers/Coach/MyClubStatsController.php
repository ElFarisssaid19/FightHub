<?php

namespace App\Http\Controllers\Coach;

use App\Enums\FighterLevel;
use App\Enums\Sex;
use App\Http\Controllers\Controller;
use App\Models\Fighter;
use App\Support\CategoryPresets;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MyClubStatsController extends Controller
{
    /**
     * Figures of the coach's club: active and archived fighters, active fighters by sex,
     * by level and by age group (age groups of the default category preset, plus
     * "Hors catégorie" for the ages outside every group).
     */
    public function __invoke(Request $request, CategoryPresets $presets): JsonResponse
    {
        $club = MyClubController::clubOf($request);
        $fighters = Fighter::query()->forClub($club)->get(['id', 'sex', 'level', 'birth_date']);
        $ages = $fighters->map(fn (Fighter $fighter): int => $fighter->age);

        $ageGroups = collect($presets->get()['age_groups'])
            ->map(fn (array $group, string $key): array => [
                'key' => $key,
                'label' => $group['label'],
                'age_min' => $group['age_min'],
                'age_max' => $group['age_max'],
                'count' => $ages->filter(fn (int $age): bool => $age >= $group['age_min'] && $age <= $group['age_max'])->count(),
            ])
            ->values();

        return response()->json([
            'data' => [
                'active' => $fighters->count(),
                'archived' => Fighter::onlyTrashed()->forClub($club)->count(),
                'by_sex' => array_map(fn (Sex $sex): array => [
                    'value' => $sex->value,
                    'label' => $sex->label(),
                    'count' => $fighters->where('sex', $sex)->count(),
                ], Sex::cases()),
                'by_level' => array_map(fn (FighterLevel $level): array => [
                    'value' => $level->value,
                    'label' => $level->label(),
                    'count' => $fighters->where('level', $level)->count(),
                ], FighterLevel::cases()),
                'by_age_group' => [
                    ...$ageGroups,
                    [
                        'key' => 'other',
                        'label' => 'Hors catégorie',
                        'age_min' => null,
                        'age_max' => null,
                        'count' => $fighters->count() - $ageGroups->sum('count'),
                    ],
                ],
            ],
        ]);
    }
}

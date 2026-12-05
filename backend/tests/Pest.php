<?php

use Illuminate\Foundation\Testing\LazilyRefreshDatabase;
use Tests\TestCase;

/*
|--------------------------------------------------------------------------
| Test Case
|--------------------------------------------------------------------------
|
| Feature tests run against the Laravel application, using an in-memory
| SQLite database (see phpunit.xml). The database is migrated lazily, the
| first time a test touches it, and rolled back after each test.
|
*/

pest()->extend(TestCase::class)->use(LazilyRefreshDatabase::class)->in('Feature');

/*
|--------------------------------------------------------------------------
| Helpers
|--------------------------------------------------------------------------
*/

/**
 * A valid fighter creation / update payload (a 20-year-old male, 62.5 kg).
 *
 * @param  array<string, mixed>  $overrides
 * @return array<string, mixed>
 */
function validFighterPayload(array $overrides = []): array
{
    return [
        'first_name' => 'Yassine',
        'last_name' => 'El Amrani',
        'birth_date' => now()->subYears(20)->subDays(10)->toDateString(),
        'sex' => 'male',
        'weight_kg' => '62.5',
        'height_cm' => 175,
        'level' => 'intermediate',
        'license_number' => null,
        'wins' => 4,
        'losses' => 1,
        'draws' => 0,
        'notes' => 'Garde à gauche.',
        ...$overrides,
    ];
}

<?php

use App\Enums\FighterLevel;
use App\Enums\Sex;
use App\Models\Club;
use App\Models\Fighter;
use App\Models\Registration;
use Illuminate\Database\QueryException;
use Illuminate\Support\Carbon;

it('computes the age in full years on a given date', function (string $birthDate, string $on, int $age) {
    $fighter = Fighter::factory()->make(['birth_date' => $birthDate]);

    expect($fighter->ageOn($on))->toBe($age)
        ->and($fighter->ageOn(Carbon::parse($on)))->toBe($age);
})->with([
    'day before the birthday' => ['2010-06-15', '2026-06-14', 15],
    'on the birthday' => ['2010-06-15', '2026-06-15', 16],
    'day after the birthday' => ['2010-06-15', '2026-06-16', 16],
    'last day of the year before a January birthday' => ['2010-01-01', '2025-12-31', 15],
    'born on February 29, on February 28 of a non-leap year' => ['2008-02-29', '2026-02-28', 17],
    'born on February 29, on March 1 of a non-leap year' => ['2008-02-29', '2026-03-01', 18],
    'born on February 29, on February 29 of a leap year' => ['2008-02-29', '2028-02-29', 20],
]);

it('computes the current age from today in Casablanca, not in UTC', function () {
    $fighter = Fighter::factory()->make(['birth_date' => '2010-06-15']);

    $this->travelTo(Carbon::parse('2026-06-14 23:30:00', 'UTC'));

    expect($fighter->age)->toBe(16)
        ->and($fighter->ageOn(Carbon::parse('2026-06-14 23:30:00', 'UTC')))->toBe(16)
        ->and($fighter->ageOn(Carbon::parse('2026-06-14 22:30:00', 'UTC')))->toBe(15);
});

it('exposes the full name and the record', function () {
    $fighter = Fighter::factory()->make([
        'first_name' => 'Fatima Zahra',
        'last_name' => 'El Idrissi',
        'wins' => 12,
        'losses' => 3,
        'draws' => 1,
    ]);

    expect($fighter->full_name)->toBe('Fatima Zahra El Idrissi')
        ->and($fighter->record)->toBe('12-3-1');
});

it('defaults the record to 0-0-0 at the database level', function () {
    $id = Fighter::query()->insertGetId([
        'club_id' => Club::factory()->create()->id,
        'first_name' => 'Amine',
        'last_name' => 'Tazi',
        'birth_date' => '2000-01-01',
        'sex' => 'male',
        'weight_kg' => '70.00',
        'level' => 'beginner',
    ]);

    expect(Fighter::find($id)->record)->toBe('0-0-0');
});

it('casts its attributes', function () {
    $fighter = Fighter::factory()->create([
        'birth_date' => '2005-03-10',
        'sex' => Sex::Female,
        'level' => FighterLevel::Advanced,
        'weight_kg' => 61.4,
    ])->fresh();

    expect($fighter->birth_date)->toBeInstanceOf(Carbon::class)
        ->and($fighter->birth_date->toDateString())->toBe('2005-03-10')
        ->and($fighter->sex)->toBe(Sex::Female)
        ->and($fighter->level)->toBe(FighterLevel::Advanced)
        ->and($fighter->weight_kg)->toBe('61.40')
        ->and($fighter->wins)->toBeInt();
});

it('belongs to a club and has registrations', function () {
    $club = Club::factory()->create();
    $fighter = Fighter::factory()->for($club)->create();
    $registration = Registration::factory()->for($fighter)->create();

    expect($fighter->club->is($club))->toBeTrue()
        ->and($fighter->registrations->modelKeys())->toBe([$registration->id]);
});

it('filters fighters by club', function () {
    $club = Club::factory()->create();
    $own = Fighter::factory()->count(2)->for($club)->create();
    Fighter::factory()->create();

    expect(Fighter::forClub($club)->pluck('id')->all())->toEqualCanonicalizing($own->modelKeys())
        ->and(Fighter::forClub($club->id)->count())->toBe(2);
});

it('searches fighters by name words and license number', function (string $term, array $expected) {
    $club = Club::factory()->create();
    Fighter::factory()->for($club)->create(['first_name' => 'Youssef', 'last_name' => 'Benali', 'license_number' => 'LIC-00000001']);
    Fighter::factory()->for($club)->create(['first_name' => 'Yassine', 'last_name' => 'El Fassi', 'license_number' => null]);
    Fighter::factory()->for($club)->create(['first_name' => 'Salma', 'last_name' => 'Benjelloun', 'license_number' => 'LIC-00000003']);

    expect(Fighter::search($term)->orderBy('id')->pluck('first_name')->all())->toBe($expected);
})->with([
    'first name' => ['youssef', ['Youssef']],
    'part of last names' => ['Ben', ['Youssef', 'Salma']],
    'several words' => ['yassine fassi', ['Yassine']],
    'words in any order' => ['Benali Youssef', ['Youssef']],
    'license number' => ['00000003', ['Salma']],
    'no match' => ['Hamza', []],
    'empty term' => ['  ', ['Youssef', 'Yassine', 'Salma']],
]);

it('is soft deleted and stays attached to its past registrations', function () {
    $fighter = Fighter::factory()->create();
    $registration = Registration::factory()->for($fighter)->create();

    $fighter->delete();

    expect(Fighter::count())->toBe(0)
        ->and(Fighter::withTrashed()->count())->toBe(1)
        ->and($registration->fresh()->fighter->is($fighter))->toBeTrue();
});

it('cannot be permanently deleted while registered to a tournament', function () {
    $fighter = Fighter::factory()->create();
    Registration::factory()->for($fighter)->create();

    expect(fn () => $fighter->forceDelete())->toThrow(QueryException::class);
});

it('rejects a duplicate license number', function () {
    Fighter::factory()->create(['license_number' => 'LIC-12345678']);

    expect(fn () => Fighter::factory()->create(['license_number' => 'LIC-12345678']))->toThrow(QueryException::class);
});

it('generates realistic weights for the age and sex', function (string $sex, int $age, float $min, float $max) {
    $fighters = Fighter::factory()->count(15)->recycle(Club::factory()->create())
        ->state(['sex' => $sex])->aged($age)->create();

    foreach ($fighters as $fighter) {
        expect($fighter->age)->toBe($age)
            ->and((float) $fighter->weight_kg)->toBeGreaterThanOrEqual($min)->toBeLessThanOrEqual($max);
    }
})->with([
    'boy aged 10' => ['male', 10, 25, 45],
    'girl aged 12' => ['female', 12, 33, 55],
    'man aged 25' => ['male', 25, 60, 95],
    'woman aged 30' => ['female', 30, 48, 75],
]);

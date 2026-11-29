<?php

use App\Enums\Corner;
use App\Enums\Discipline;
use App\Enums\TournamentStatus;
use App\Models\Bout;
use App\Models\Category;
use App\Models\Fighter;
use App\Models\Registration;
use App\Models\Tournament;
use App\Models\User;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

it('finds the category using the fighter age on the start date', function () {
    $this->travelTo(Carbon::parse('2026-11-28 10:00'));
    $tournament = Tournament::factory()->startingOn('2027-01-16')->create();
    $cadets = Category::factory()->for($tournament)->ages(14, 15)->weights(57, 63)->create();
    $juniors = Category::factory()->for($tournament)->ages(16, 17)->weights(57, 60)->create();
    $fighter = Fighter::factory()->male()->create(['birth_date' => '2011-01-10']);

    expect($fighter->age)->toBe(15)
        ->and($tournament->findCategoryFor($fighter, '59.00')?->is($juniors))->toBeTrue()
        ->and($tournament->findCategoryFor($fighter, '62.00'))->toBeNull();
});

it('places a weight exactly on a limit in the lighter category', function (string $weight, string $expected) {
    $tournament = Tournament::factory()->startingOn('2027-01-16')->create();
    Category::factory()->for($tournament)->ages(18, 40)->weights(null, 55)->create(['name' => '-55 kg', 'sort_order' => 1]);
    Category::factory()->for($tournament)->ages(18, 40)->weights(55, 60)->create(['name' => '-60 kg', 'sort_order' => 2]);
    Category::factory()->for($tournament)->ages(18, 40)->openClass(60)->create(['name' => '+60 kg', 'sort_order' => 3]);
    $fighter = Fighter::factory()->male()->create(['birth_date' => '2000-05-05']);

    expect($tournament->findCategoryFor($fighter, $weight)?->name)->toBe($expected);
})->with([
    ['50.00', '-55 kg'],
    ['55.00', '-55 kg'],
    ['55.01', '-60 kg'],
    ['60.00', '-60 kg'],
    ['60.01', '+60 kg'],
]);

it('ignores categories of the other sex', function () {
    $tournament = Tournament::factory()->startingOn('2027-01-16')->create();
    Category::factory()->for($tournament)->male()->ages(18, 40)->weights(null, null)->create();
    $fighter = Fighter::factory()->female()->create(['birth_date' => '2000-05-05']);

    expect($tournament->findCategoryFor($fighter, '58.00'))->toBeNull();
});

it('picks the first matching category by sort order when categories overlap', function () {
    $tournament = Tournament::factory()->startingOn('2027-01-16')->create();
    Category::factory()->for($tournament)->ages(18, 40)->weights(null, null)->create(['name' => 'Open', 'sort_order' => 2]);
    Category::factory()->for($tournament)->ages(18, 40)->weights(55, 60)->create(['name' => '-60 kg', 'sort_order' => 1]);
    $fighter = Fighter::factory()->male()->create(['birth_date' => '2000-05-05']);

    expect($tournament->findCategoryFor($fighter, '58.00')->name)->toBe('-60 kg');
});

it('reuses the loaded categories without querying again', function () {
    $tournament = Tournament::factory()->startingOn('2027-01-16')->withPresetCategories()->create();
    $fighter = Fighter::factory()->male()->create(['birth_date' => '2000-05-05']);
    $tournament->load('categories');

    DB::enableQueryLog();
    $category = $tournament->findCategoryFor($fighter, '70.50');

    expect(DB::getQueryLog())->toBeEmpty()
        ->and($category->name)->toBe('Seniors Masculin -71 kg');
});

it('filters tournaments by status', function () {
    $draft = Tournament::factory()->draft()->create();
    $open = Tournament::factory()->registrationOpen()->create();
    $completed = Tournament::factory()->completed()->create();

    expect(Tournament::withStatus(TournamentStatus::Draft, TournamentStatus::Completed)->pluck('id')->all())
        ->toEqualCanonicalizing([$draft->id, $completed->id])
        ->and(Tournament::openForRegistration()->pluck('id')->all())->toBe([$open->id])
        ->and(Tournament::published()->pluck('id')->all())->toEqualCanonicalizing([$open->id, $completed->id]);
});

it('defaults to the draft status and no weigh-in tolerance', function () {
    expect((new Tournament)->status)->toBe(TournamentStatus::Draft)
        ->and((new Tournament)->weigh_in_tolerance_kg)->toBe('0.00');
});

it('casts its attributes', function () {
    $tournament = Tournament::factory()->create([
        'discipline' => Discipline::MuayThai,
        'starts_on' => '2027-03-06',
        'ends_on' => '2027-03-07',
        'registration_deadline' => '2027-02-28 23:59:00',
        'weigh_in_tolerance_kg' => 0.5,
    ])->fresh();

    expect($tournament->discipline)->toBe(Discipline::MuayThai)
        ->and($tournament->status)->toBe(TournamentStatus::Draft)
        ->and($tournament->starts_on->toDateString())->toBe('2027-03-06')
        ->and($tournament->ends_on->toDateString())->toBe('2027-03-07')
        ->and($tournament->registration_deadline->format('Y-m-d H:i'))->toBe('2027-02-28 23:59')
        ->and($tournament->weigh_in_tolerance_kg)->toBe('0.50');
});

it('has a creator, categories, registrations and bouts', function () {
    $admin = User::factory()->superAdmin()->create();
    $tournament = Tournament::factory()->create(['created_by' => $admin->id]);
    $category = Category::factory()->for($tournament)->create();
    $registration = Registration::factory()->for($tournament)->create();
    $bout = Bout::factory()->for($category)->create();

    expect($tournament->creator->is($admin))->toBeTrue()
        ->and($tournament->categories->modelKeys())->toBe([$category->id])
        ->and($tournament->registrations->modelKeys())->toBe([$registration->id])
        ->and($tournament->bouts->modelKeys())->toBe([$bout->id]);
});

it('deletes its categories, registrations and bouts along with it', function () {
    $tournament = Tournament::factory()->create();
    $category = Category::factory()->for($tournament)->create();
    $red = Registration::factory()->for($tournament)->for($category)->create();
    $blue = Registration::factory()->for($tournament)->for($category)->create();
    $final = Bout::factory()->for($category)->round(2)->create();
    Bout::factory()->for($category)->between($red, $blue)->wonBy($red)->feeding($final, Corner::Red)->create();

    $tournament->delete();

    expect(Category::count())->toBe(0)
        ->and(Registration::count())->toBe(0)
        ->and(Bout::count())->toBe(0)
        ->and(Fighter::count())->toBe(2);
});

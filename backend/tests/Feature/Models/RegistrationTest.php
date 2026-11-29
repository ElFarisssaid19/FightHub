<?php

use App\Enums\RegistrationStatus;
use App\Models\Category;
use App\Models\Club;
use App\Models\Fighter;
use App\Models\Registration;
use App\Models\Tournament;
use App\Models\User;
use Illuminate\Database\QueryException;
use Illuminate\Support\Carbon;

it('allows only one registration per tournament and fighter', function () {
    $tournament = Tournament::factory()->registrationOpen()->create();
    $fighter = Fighter::factory()->create();
    Registration::factory()->for($tournament)->for($fighter)->create();

    expect(fn () => Registration::factory()->for($tournament)->for($fighter)->create())
        ->toThrow(QueryException::class);
});

it('lets a fighter register to several tournaments', function () {
    $fighter = Fighter::factory()->create();
    Registration::factory()->count(2)->for($fighter)->create();

    expect($fighter->registrations)->toHaveCount(2);
});

it('uses the weigh-in weight as effective weight once weighed in', function () {
    $registered = Registration::factory()->create(['declared_weight_kg' => '59.80']);
    $weighed = Registration::factory()->weighedIn('60.30')->create(['declared_weight_kg' => '59.80']);

    expect($registered->fresh()->effective_weight_kg)->toBe('59.80')
        ->and($weighed->fresh()->effective_weight_kg)->toBe('60.30')
        ->and($weighed->status)->toBe(RegistrationStatus::WeighedIn)
        ->and($weighed->weighed_at)->toBeInstanceOf(Carbon::class);
});

it('keeps the club snapshot when the fighter changes club', function () {
    $oldClub = Club::factory()->create();
    $fighter = Fighter::factory()->for($oldClub)->create();
    $registration = Registration::factory()->for($fighter)->create();

    $fighter->update(['club_id' => Club::factory()->create()->id]);

    expect($registration->fresh()->club->is($oldClub))->toBeTrue();
});

it('snapshots the fighter club and is registered by one of its coaches', function () {
    $club = Club::factory()->create();
    $coach = User::factory()->coach($club)->create();
    $registration = Registration::factory()->for(Fighter::factory()->for($club))->create();

    expect($registration->club_id)->toBe($club->id)
        ->and($registration->registeredBy->is($coach))->toBeTrue();
});

it('is placed in the matching category', function () {
    $tournament = Tournament::factory()->registrationOpen()->startingOn('2027-01-16')->create();
    $category = Category::factory()->for($tournament)->ages(18, 40)->weights(55, 60)->create();
    $fighter = Fighter::factory()->male()->create(['birth_date' => '2000-05-05']);

    $registration = Registration::factory()->for($tournament)->for($fighter)->inMatchingCategory()
        ->create(['declared_weight_kg' => '58.00']);

    expect($registration->category->is($category))->toBeTrue();
});

it('loses its category when the category is deleted', function () {
    $category = Category::factory()->create();
    $registration = Registration::factory()->for($category->tournament)->for($category)->create();

    $category->delete();

    expect($registration->fresh()->category_id)->toBeNull();
});

it('belongs to a tournament, a fighter, a club, a category and the user who registered it', function () {
    $tournament = Tournament::factory()->create();
    $category = Category::factory()->for($tournament)->create();
    $fighter = Fighter::factory()->create();
    $registration = Registration::factory()->for($tournament)->for($fighter)->for($category)->withdrawn()->create()->fresh();

    expect($registration->tournament->is($tournament))->toBeTrue()
        ->and($registration->fighter->is($fighter))->toBeTrue()
        ->and($registration->club->is($fighter->club))->toBeTrue()
        ->and($registration->category->is($category))->toBeTrue()
        ->and($registration->registeredBy)->toBeInstanceOf(User::class)
        ->and($registration->status)->toBe(RegistrationStatus::Withdrawn)
        ->and($registration->declared_weight_kg)->toMatch('/^\d+\.\d{2}$/');
});

it('defaults to the registered status', function () {
    expect((new Registration)->status)->toBe(RegistrationStatus::Registered);
});

<?php

use App\Enums\BoutMethod;
use App\Enums\BoutStatus;
use App\Enums\Corner;
use App\Models\Bout;
use App\Models\Category;
use App\Models\Registration;
use Illuminate\Database\QueryException;
use Illuminate\Support\Carbon;

/**
 * @return array{0: Category, 1: Registration, 2: Registration}
 */
function categoryWithTwoFighters(): array
{
    $category = Category::factory()->create();
    $registrations = Registration::factory()->count(2)->for($category->tournament)->for($category)->create();

    return [$category, $registrations[0], $registrations[1]];
}

it('allows only one bout per category, round and position', function () {
    $category = Category::factory()->create();
    Bout::factory()->for($category)->create(['round' => 1, 'position' => 1]);

    expect(fn () => Bout::factory()->for($category)->create(['round' => 1, 'position' => 1]))
        ->toThrow(QueryException::class);
});

it('allows the same position in another round or category', function () {
    $category = Category::factory()->create();
    Bout::factory()->for($category)->create(['round' => 1, 'position' => 1]);
    Bout::factory()->for($category)->create(['round' => 2, 'position' => 1]);
    Bout::factory()->create(['round' => 1, 'position' => 1]);

    expect(Bout::count())->toBe(3);
});

it('links the red, blue and winning registrations', function () {
    [$category, $red, $blue] = categoryWithTwoFighters();
    $bout = Bout::factory()->for($category)->between($red, $blue)->wonBy($blue, BoutMethod::Ko)->create()->fresh();

    expect($bout->red->is($red))->toBeTrue()
        ->and($bout->blue->is($blue))->toBeTrue()
        ->and($bout->winner->is($blue))->toBeTrue()
        ->and($bout->tournament->is($category->tournament))->toBeTrue()
        ->and($bout->category->is($category))->toBeTrue()
        ->and($bout->method)->toBe(BoutMethod::Ko)
        ->and($bout->status)->toBe(BoutStatus::Completed)
        ->and($bout->completed_at)->toBeInstanceOf(Carbon::class);
});

it('knows the next bout, the corner the winner goes to and the previous bouts', function () {
    $category = Category::factory()->create();
    $final = Bout::factory()->for($category)->round(2)->create();
    $first = Bout::factory()->for($category)->feeding($final, Corner::Red)->create();
    $second = Bout::factory()->for($category)->feeding($final, Corner::Blue)->create();

    expect($first->fresh()->nextBout->is($final))->toBeTrue()
        ->and($second->fresh()->next_corner)->toBe(Corner::Blue)
        ->and($final->previousBouts->modelKeys())->toEqualCanonicalizing([$first->id, $second->id])
        ->and($final->nextBout)->toBeNull();
});

it('forgets the next bout when that bout is deleted', function () {
    $category = Category::factory()->create();
    $final = Bout::factory()->for($category)->round(2)->create();
    $semi = Bout::factory()->for($category)->feeding($final, Corner::Red)->create();

    $final->delete();

    expect($semi->fresh()->next_bout_id)->toBeNull();
});

it('identifies a bye', function () {
    [$category, $red] = categoryWithTwoFighters();

    $bye = Bout::factory()->for($category)->bye($red)->create();
    $pending = Bout::factory()->for($category)->create();

    expect($bye->isBye())->toBeTrue()
        ->and($bye->winner->is($red))->toBeTrue()
        ->and($pending->isBye())->toBeFalse()
        ->and($pending->status)->toBe(BoutStatus::Pending);
});

it('returns the loser of a completed bout', function () {
    [$category, $red, $blue] = categoryWithTwoFighters();

    $redWins = Bout::factory()->for($category)->between($red, $blue)->wonBy($red)->create();
    $blueWins = Bout::factory()->for($category)->between($red, $blue)->wonBy($blue)->create();

    expect($redWins->loser()->is($blue))->toBeTrue()
        ->and($blueWins->loser()->is($red))->toBeTrue();
});

it('has no loser while pending or for a bye', function () {
    [$category, $red, $blue] = categoryWithTwoFighters();

    $pending = Bout::factory()->for($category)->between($red, $blue)->create();
    $bye = Bout::factory()->for($category)->bye($red)->create();

    expect($pending->loser())->toBeNull()
        ->and($bye->loser())->toBeNull();
});

it('returns the corner of a registration', function () {
    [$category, $red, $blue] = categoryWithTwoFighters();
    $outsider = Registration::factory()->for($category->tournament)->create();
    $bout = Bout::factory()->for($category)->between($red, $blue)->create()->fresh();

    expect($bout->cornerOf($red))->toBe(Corner::Red)
        ->and($bout->cornerOf($blue))->toBe(Corner::Blue)
        ->and($bout->cornerOf($blue->id))->toBe(Corner::Blue)
        ->and($bout->cornerOf($outsider))->toBeNull();
});

it('defaults to the pending status', function () {
    expect((new Bout)->status)->toBe(BoutStatus::Pending);
});

<?php

use App\Enums\Sex;
use App\Models\Bout;
use App\Models\Category;
use App\Models\Registration;
use App\Models\Tournament;

it('matches fighters of a "-60 kg" category following "-55 kg"', function (Sex $sex, int $age, string $weight, bool $matches) {
    $category = Category::factory()->make(['sex' => Sex::Male, 'age_min' => 14, 'age_max' => 15, 'weight_min' => '55.00', 'weight_max' => '60.00']);

    expect($category->matches($sex, $age, $weight))->toBe($matches);
})->with([
    'exactly on weight_min (belongs to -55 kg)' => [Sex::Male, 14, '55.00', false],
    'just above weight_min' => [Sex::Male, 14, '55.01', true],
    'in the middle' => [Sex::Male, 15, '57.30', true],
    'exactly on weight_max' => [Sex::Male, 15, '60.00', true],
    'just above weight_max' => [Sex::Male, 15, '60.01', false],
    'below the minimum age' => [Sex::Male, 13, '58.00', false],
    'exactly the minimum age' => [Sex::Male, 14, '58.00', true],
    'exactly the maximum age' => [Sex::Male, 15, '58.00', true],
    'above the maximum age' => [Sex::Male, 16, '58.00', false],
    'other sex' => [Sex::Female, 14, '58.00', false],
]);

it('matches an open class without upper bound', function (string $weight, bool $matches) {
    $category = Category::factory()->openClass(91)->ages(18, 40)->make();

    expect($category->matches(Sex::Male, 25, $weight))->toBe($matches);
})->with([
    'exactly on the limit (belongs to -91 kg)' => ['91.00', false],
    'just above the limit' => ['91.01', true],
    'heavyweight' => ['140.00', true],
]);

it('matches a first category without lower bound', function (string $weight, bool $matches) {
    $category = Category::factory()->weights(null, 28)->ages(10, 11)->make();

    expect($category->matches(Sex::Male, 10, $weight))->toBe($matches);
})->with([
    'very light' => ['20.00', true],
    'exactly on weight_max' => ['28.00', true],
    'just above weight_max' => ['28.01', false],
]);

it('matches any weight when both bounds are null', function () {
    $category = Category::factory()->weights(null, null)->make();

    expect($category->matches(Sex::Male, 14, '30.00'))->toBeTrue()
        ->and($category->matches(Sex::Male, 14, 130))->toBeTrue();
});

it('accepts numeric weights as well as decimal strings', function () {
    $category = Category::factory()->weights(55, 60)->make();

    expect($category->matches(Sex::Male, 14, 60))->toBeTrue()
        ->and($category->matches(Sex::Male, 14, 55.0))->toBeFalse()
        ->and($category->matches(Sex::Male, 14, 55.01))->toBeTrue();
});

it('describes its rules in French', function (Closure $makeCategory, string $label, string $weightLabel) {
    $category = $makeCategory();

    expect($category->label)->toBe($label)
        ->and($category->weight_label)->toBe($weightLabel);
})->with([
    'weight class' => [fn () => Category::factory()->ages(15, 16)->weights(57, 60)->make(), 'Masculin · 15-16 ans · -60 kg', '-60 kg'],
    'decimal limit' => [fn () => Category::factory()->female()->ages(18, 40)->weights(60, 63.5)->make(), 'Féminin · 18-40 ans · -63,5 kg', '-63,5 kg'],
    'open class' => [fn () => Category::factory()->ages(18, 40)->openClass(91)->make(), 'Masculin · 18-40 ans · +91 kg', '+91 kg'],
    'single age' => [fn () => Category::factory()->ages(12, 12)->weights(null, null)->make(), 'Masculin · 12 ans · Toutes catégories', 'Toutes catégories'],
]);

it('casts its attributes', function () {
    $category = Category::factory()->female()->weights(55, null)->create(['age_min' => 16, 'age_max' => 17])->fresh();

    expect($category->sex)->toBe(Sex::Female)
        ->and($category->age_min)->toBe(16)
        ->and($category->weight_min)->toBe('55.00')
        ->and($category->weight_max)->toBeNull()
        ->and($category->sort_order)->toBeInt();
});

it('belongs to a tournament and has registrations and bouts', function () {
    $tournament = Tournament::factory()->create();
    $category = Category::factory()->for($tournament)->create();
    $registration = Registration::factory()->for($tournament)->for($category)->create();
    $bout = Bout::factory()->for($category)->create();

    expect($category->tournament->is($tournament))->toBeTrue()
        ->and($category->registrations->modelKeys())->toBe([$registration->id])
        ->and($category->bouts->modelKeys())->toBe([$bout->id]);
});

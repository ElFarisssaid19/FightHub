<?php

use App\Enums\Sex;
use App\Models\Category;
use App\Support\CategoryPresets;

it('turns the default preset into named and ordered category rows', function () {
    $rows = collect(app(CategoryPresets::class)->rows());

    expect($rows->pluck('sort_order')->all())->toBe(range(1, $rows->count()))
        ->and($rows->first())->toBe([
            'name' => 'Benjamins Masculin -28 kg',
            'sex' => 'male',
            'age_min' => 10,
            'age_max' => 11,
            'weight_min' => null,
            'weight_max' => '28.00',
            'sort_order' => 1,
        ])
        ->and($rows->pluck('name'))->toContain('Cadets Masculin -57 kg', 'Seniors Masculin -63,5 kg', 'Seniors Masculin +91 kg', 'Juniors Féminin +70 kg');
});

it('chains the weight classes of each age group and sex without gaps', function () {
    $groups = collect(app(CategoryPresets::class)->rows())->groupBy(fn ($row) => "{$row['age_min']}-{$row['sex']}");

    foreach ($groups as $rows) {
        expect($rows->first()['weight_min'])->toBeNull()
            ->and($rows->last()['weight_max'])->toBeNull();

        $rows->sliding(2)->each(fn ($pair) => expect($pair->last()['weight_min'])->toBe($pair->first()['weight_max']));
    }

    expect($groups)->toHaveCount(12);
});

it('puts every fighter aged 10 to 60 in exactly one category', function () {
    $categories = collect(app(CategoryPresets::class)->rows())->map(fn ($row) => new Category($row));

    foreach (Sex::cases() as $sex) {
        foreach (range(10, 60) as $age) {
            foreach (['20.00', '28.00', '28.01', '57.00', '63.50', '63.51', '91.00', '91.01', '150.00'] as $weight) {
                $matching = $categories->filter(fn (Category $category) => $category->matches($sex, $age, $weight));

                expect($matching)->toHaveCount(1, "{$sex->value}, {$age} ans, {$weight} kg");
            }
        }
    }
});

it('keeps only the requested age groups and sexes', function () {
    $rows = collect(app(CategoryPresets::class)->rows(null, ['cadets'], [Sex::Female]));

    expect($rows->pluck('sex')->unique()->all())->toBe(['female'])
        ->and($rows->pluck('age_min')->unique()->all())->toBe([14])
        ->and($rows->pluck('name')->first())->toBe('Cadets Féminin -42 kg')
        ->and($rows->pluck('sort_order')->all())->toBe(range(1, $rows->count()));
});

it('lists the available presets', function () {
    expect(app(CategoryPresets::class)->options())->toBe([
        ['value' => 'kickboxing_amateur', 'label' => 'Kickboxing amateur (valeurs par défaut)'],
    ]);
});

it('rejects an unknown preset', function () {
    app(CategoryPresets::class)->rows('unknown');
})->throws(InvalidArgumentException::class, 'Préréglage de catégories inconnu : unknown.');

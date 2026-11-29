<?php

use App\Enums\BoutMethod;
use App\Enums\BoutStatus;
use App\Enums\Corner;
use App\Enums\Discipline;
use App\Enums\FighterLevel;
use App\Enums\RegistrationStatus;
use App\Enums\Sex;
use App\Enums\TournamentStatus;
use App\Enums\UserRole;

dataset('enums', [
    'UserRole' => [UserRole::class, ['super_admin', 'coach']],
    'Sex' => [Sex::class, ['male', 'female']],
    'FighterLevel' => [FighterLevel::class, ['beginner', 'intermediate', 'advanced']],
    'Discipline' => [Discipline::class, ['kickboxing', 'k1', 'muay_thai', 'boxing', 'mma']],
    'TournamentStatus' => [TournamentStatus::class, ['draft', 'registration_open', 'registration_closed', 'weigh_in', 'drawn', 'in_progress', 'completed']],
    'RegistrationStatus' => [RegistrationStatus::class, ['registered', 'weighed_in', 'withdrawn', 'disqualified']],
    'BoutStatus' => [BoutStatus::class, ['pending', 'completed', 'bye']],
    'BoutMethod' => [BoutMethod::class, ['decision', 'ko', 'tko', 'walkover', 'disqualification']],
    'Corner' => [Corner::class, ['red', 'blue']],
]);

test('each enum stores the expected string values', function (string $enum, array $values) {
    expect(array_column($enum::cases(), 'value'))->toBe($values);
})->with('enums');

test('options list every case in order with a non-empty French label', function (string $enum, array $values) {
    $options = $enum::options();

    expect(array_column($options, 'value'))->toBe($values)
        ->and($options)->each(fn ($option) => $option->toHaveKeys(['value', 'label'])
        ->and($option->value['label'])->toBeString()->not->toBeEmpty());
})->with('enums');

test('labels are in French', function () {
    expect(UserRole::SuperAdmin->label())->toBe('Super administrateur')
        ->and(Sex::Female->label())->toBe('Féminin')
        ->and(FighterLevel::Intermediate->label())->toBe('Intermédiaire')
        ->and(Discipline::Boxing->label())->toBe('Boxe anglaise')
        ->and(TournamentStatus::RegistrationClosed->label())->toBe('Inscriptions clôturées')
        ->and(RegistrationStatus::Withdrawn->label())->toBe('Forfait')
        ->and(BoutStatus::Bye->label())->toBe('Exempt')
        ->and(BoutMethod::Tko->label())->toBe('KO technique')
        ->and(Corner::Blue->label())->toBe('Bleu');
});

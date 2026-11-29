<?php

use App\Models\Club;
use App\Models\Fighter;
use App\Models\InviteCode;
use App\Models\Registration;
use App\Models\User;
use Illuminate\Database\QueryException;

it('has coaches, fighters, invite codes and registrations', function () {
    $club = Club::factory()->create();
    $coaches = User::factory()->count(2)->coach($club)->create();
    $fighter = Fighter::factory()->for($club)->create();
    $code = InviteCode::factory()->for($club)->create();
    $registration = Registration::factory()->for($fighter)->create();

    expect($club->coaches->modelKeys())->toEqualCanonicalizing($coaches->modelKeys())
        ->and($club->fighters->modelKeys())->toBe([$fighter->id])
        ->and($club->inviteCodes->modelKeys())->toBe([$code->id])
        ->and($club->registrations->modelKeys())->toBe([$registration->id]);
});

it('only counts coaches among the club users', function () {
    $club = Club::factory()->create();
    User::factory()->coach($club)->create();
    User::factory()->superAdmin()->create(['club_id' => $club->id]);

    expect($club->coaches)->toHaveCount(1);
});

it('cannot be deleted while it has fighters', function () {
    $club = Club::factory()->create();
    Fighter::factory()->for($club)->create();

    expect(fn () => $club->delete())->toThrow(QueryException::class);
});

it('cannot be deleted while it has soft-deleted fighters, to keep their history', function () {
    $club = Club::factory()->create();
    Fighter::factory()->for($club)->create()->delete();

    expect(fn () => $club->delete())->toThrow(QueryException::class);
});

it('cannot be deleted while it has coaches', function () {
    $club = Club::factory()->create();
    User::factory()->coach($club)->create();

    expect(fn () => $club->delete())->toThrow(QueryException::class);
});

it('deletes its invite codes along with it', function () {
    $club = Club::factory()->create();
    InviteCode::factory()->for($club)->create();

    $club->delete();

    expect(InviteCode::count())->toBe(0);
});

it('generates unique slugs', function () {
    Club::factory()->create(['slug' => 'atlas-fight-club']);
    Club::factory()->create(['slug' => 'atlas-fight-club-2']);

    expect(Club::uniqueSlug('Atlas Fight Club'))->toBe('atlas-fight-club-3')
        ->and(Club::uniqueSlug('Fès Fighting Academy'))->toBe('fes-fighting-academy');
});

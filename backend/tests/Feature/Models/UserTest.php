<?php

use App\Enums\UserRole;
use App\Models\Club;
use App\Models\User;
use Illuminate\Support\Facades\Hash;

it('identifies a coach and the club they belong to', function () {
    $club = Club::factory()->create();
    $coach = User::factory()->coach($club)->create();

    expect($coach->fresh()->role)->toBe(UserRole::Coach)
        ->and($coach->isCoach())->toBeTrue()
        ->and($coach->isSuperAdmin())->toBeFalse()
        ->and($coach->club->is($club))->toBeTrue();
});

it('identifies the super admin, who has no club', function () {
    $admin = User::factory()->superAdmin()->create()->fresh();

    expect($admin->role)->toBe(UserRole::SuperAdmin)
        ->and($admin->isSuperAdmin())->toBeTrue()
        ->and($admin->isCoach())->toBeFalse()
        ->and($admin->club)->toBeNull();
});

it('defaults to the coach role before being saved', function () {
    expect((new User)->role)->toBe(UserRole::Coach);
});

it('hashes the password when it is set', function () {
    $user = User::factory()->create(['password' => 'secret-password']);

    expect($user->password)->not->toBe('secret-password')
        ->and(Hash::check('secret-password', $user->password))->toBeTrue();
});

it('hides the password and remember token when serialized', function () {
    $user = User::factory()->create();

    expect($user->toArray())->not->toHaveKeys(['password', 'remember_token'])
        ->toHaveKeys(['role', 'club_id', 'phone']);
});

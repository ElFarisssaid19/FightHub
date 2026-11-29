<?php

use App\Enums\UserRole;
use App\Http\Requests\Auth\RegisterRequest;
use App\Models\Club;
use App\Models\InviteCode;
use App\Models\User;

beforeEach(function () {
    $this->fromSpa();
});

/**
 * Valid sign-up payload for the given code.
 *
 * @return array<string, mixed>
 */
function registration(string $code, array $overrides = []): array
{
    return [
        'code' => $code,
        'name' => 'Hamza Ouali',
        'email' => 'hamza@atlas.ma',
        'phone' => '06 12 34 56 78',
        'password' => 'motdepasse1',
        'password_confirmation' => 'motdepasse1',
        ...$overrides,
    ];
}

it('creates a coach in the code club, consumes the code and signs the coach in', function () {
    $this->freezeSecond();
    $club = Club::factory()->create(['name' => 'Atlas Fight', 'city' => 'Marrakech']);
    $inviteCode = InviteCode::factory()->create(['club_id' => $club->id, 'code' => 'FH-7KQ2-M9XT']);

    $this->postJson('/api/auth/register', registration('fh-7kq2-m9xt'))
        ->assertCreated()
        ->assertJsonPath('data.role', 'coach')
        ->assertJsonPath('data.club.name', 'Atlas Fight')
        ->assertJsonPath('data.phone', '0612345678');

    $coach = User::query()->where('email', 'hamza@atlas.ma')->sole();
    expect($coach->role)->toBe(UserRole::Coach)
        ->and($coach->club_id)->toBe($club->id)
        ->and($inviteCode->fresh()->used_by)->toBe($coach->id)
        ->and($inviteCode->fresh()->used_at->equalTo(now()))->toBeTrue();
    $this->assertAuthenticatedAs($coach, 'web');
});

it('refuses an unusable code with one generic error', function (Closure $makeCode) {
    $code = $makeCode();

    $this->postJson('/api/auth/register', registration($code))
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['code' => RegisterRequest::INVALID_CODE_MESSAGE]);

    expect(User::query()->where('email', 'hamza@atlas.ma')->exists())->toBeFalse();
    $this->assertGuest('web');
})->with([
    'unknown code' => [fn () => 'FH-ZZZZ-ZZZZ'],
    'used code' => [fn () => InviteCode::factory()->used()->create()->code],
    'expired code' => [fn () => InviteCode::factory()->expired()->create()->code],
    'revoked code' => [fn () => InviteCode::factory()->revoked()->create()->code],
]);

it('never lets the same code register two coaches', function () {
    $inviteCode = InviteCode::factory()->create();

    $this->postJson('/api/auth/register', registration($inviteCode->code))->assertCreated();
    $this->postJson('/api/auth/logout')->assertNoContent();

    $this->postJson('/api/auth/register', registration($inviteCode->code, ['email' => 'second@atlas.ma']))
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['code' => RegisterRequest::INVALID_CODE_MESSAGE]);

    expect(User::query()->where('email', 'second@atlas.ma')->exists())->toBeFalse()
        ->and($inviteCode->club->coaches()->count())->toBe(1);
});

it('rolls the account back when the code is consumed by a concurrent sign-up', function () {
    $inviteCode = InviteCode::factory()->create();

    // Another request consumes the code between validation and the locked update.
    User::created(function (User $user) use ($inviteCode) {
        InviteCode::query()->whereKey($inviteCode->id)->update(['used_at' => now()]);
    });

    $this->postJson('/api/auth/register', registration($inviteCode->code))
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['code' => RegisterRequest::INVALID_CODE_MESSAGE]);

    expect(User::query()->where('email', 'hamza@atlas.ma')->exists())->toBeFalse();
});

it('ignores a role or a club sent in the request', function () {
    $inviteCode = InviteCode::factory()->create();
    $otherClub = Club::factory()->create();

    $this->postJson('/api/auth/register', registration($inviteCode->code, [
        'role' => 'super_admin',
        'club_id' => $otherClub->id,
    ]))->assertCreated()->assertJsonPath('data.role', 'coach');

    $coach = User::query()->where('email', 'hamza@atlas.ma')->sole();
    expect($coach->role)->toBe(UserRole::Coach)
        ->and($coach->club_id)->toBe($inviteCode->club_id);
});

it('validates the account fields in French without consuming the code', function () {
    $inviteCode = InviteCode::factory()->create();
    User::factory()->create(['email' => 'pris@atlas.ma']);

    $this->postJson('/api/auth/register', registration($inviteCode->code, [
        'name' => '',
        'email' => 'pris@atlas.ma',
        'phone' => '12345',
        'password' => 'court',
        'password_confirmation' => 'autre',
    ]))
        ->assertUnprocessable()
        ->assertJsonValidationErrors([
            'name' => 'Le champ nom complet est obligatoire.',
            'email' => 'Un compte existe déjà avec cette adresse e-mail.',
            'phone' => 'Le numéro de téléphone doit être un numéro marocain valide (exemple : 06 12 34 56 78).',
            'password',
        ]);

    expect($inviteCode->fresh()->isUsable())->toBeTrue();
});

it('accepts an international Moroccan phone number', function () {
    $inviteCode = InviteCode::factory()->create();

    $this->postJson('/api/auth/register', registration($inviteCode->code, ['phone' => '+212 7 61 23 45 67']))
        ->assertCreated()
        ->assertJsonPath('data.phone', '0761234567');
});

it('limits sign-up attempts per IP', function () {
    foreach (range(1, 10) as $attempt) {
        $this->postJson('/api/auth/register', registration('FH-ZZZZ-ZZZZ'))->assertUnprocessable();
    }

    $this->postJson('/api/auth/register', registration('FH-ZZZZ-ZZZZ'))
        ->assertTooManyRequests()
        ->assertJsonPath('message', 'Trop de tentatives. Veuillez réessayer dans quelques instants.');
});

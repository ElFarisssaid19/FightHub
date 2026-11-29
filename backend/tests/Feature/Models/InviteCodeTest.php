<?php

use App\Models\Club;
use App\Models\InviteCode;
use App\Models\User;
use Illuminate\Database\QueryException;

afterEach(function () {
    InviteCode::generateRandomCodesUsing(null);
});

it('generates codes in the FH-XXXX-XXXX format without ambiguous characters', function () {
    $codes = collect(range(1, 200))->map(fn () => InviteCode::generateCode());

    expect($codes)->each->toMatch(InviteCode::PATTERN)
        ->and($codes->implode(''))->not->toMatch('/[01OI]/')
        ->and($codes->unique())->toHaveCount(200);
});

it('skips codes that are already taken', function () {
    InviteCode::factory()->create(['code' => 'FH-AAAA-AAAA']);
    $candidates = ['FH-AAAA-AAAA', 'FH-AAAA-AAAA', 'FH-BBBB-BBBB'];
    InviteCode::generateRandomCodesUsing(function () use (&$candidates) {
        return array_shift($candidates);
    });

    expect(InviteCode::generateCode())->toBe('FH-BBBB-BBBB');
});

it('rejects a duplicate code at the database level', function () {
    InviteCode::factory()->create(['code' => 'FH-CCCC-CCCC']);

    expect(fn () => InviteCode::factory()->create(['code' => 'FH-CCCC-CCCC']))->toThrow(QueryException::class);
});

it('tells whether a code is usable', function (Closure $makeCode, bool $usable) {
    $this->freezeTime();
    $code = $makeCode();

    expect($code->isUsable())->toBe($usable)
        ->and(InviteCode::usable()->whereKey($code->id)->exists())->toBe($usable);
})->with([
    'fresh code' => [fn () => InviteCode::factory()->create(), true],
    'code without expiry' => [fn () => InviteCode::factory()->withoutExpiry()->create(), true],
    'used code' => [fn () => InviteCode::factory()->used()->create(), false],
    'expired code' => [fn () => InviteCode::factory()->expired()->create(), false],
    'code expiring right now' => [fn () => InviteCode::factory()->create(['expires_at' => now()]), false],
    'revoked code' => [fn () => InviteCode::factory()->revoked()->create(), false],
]);

it('marks a code as used by a coach', function () {
    $this->freezeSecond();
    $code = InviteCode::factory()->create();
    $coach = User::factory()->coach($code->club)->create();

    expect($code->markAsUsed($coach))->toBeTrue()
        ->and($code->usedBy->is($coach))->toBeTrue()
        ->and($code->used_at->equalTo(now()))->toBeTrue()
        ->and($code->isUsable())->toBeFalse();
});

it('refuses to mark a code as used twice', function () {
    $code = InviteCode::factory()->create();
    $first = User::factory()->coach($code->club)->create();
    $second = User::factory()->coach($code->club)->create();
    $staleCopy = InviteCode::find($code->id);

    $code->markAsUsed($first);

    expect($staleCopy->markAsUsed($second))->toBeFalse()
        ->and($code->fresh()->used_by)->toBe($first->id);
});

it('refuses to mark a revoked or expired code as used', function (string $state) {
    $code = InviteCode::factory()->{$state}()->create();

    expect($code->markAsUsed(User::factory()->create()))->toBeFalse()
        ->and($code->fresh()->used_by)->toBeNull();
})->with(['revoked', 'expired']);

it('revokes a code once, keeping the first revocation date', function () {
    $code = InviteCode::factory()->create();

    $this->travelTo(now()->subDay());
    $code->revoke();
    $revokedAt = $code->revoked_at;
    $this->travelBack();
    $code->revoke();

    expect($code->fresh()->revoked_at->equalTo($revokedAt))->toBeTrue()
        ->and($code->isUsable())->toBeFalse();
});

it('belongs to a club, its creator and the coach who used it', function () {
    $club = Club::factory()->create();
    $admin = User::factory()->superAdmin()->create();
    $coach = User::factory()->coach($club)->create();
    $code = InviteCode::factory()->for($club)->used($coach)->create(['created_by' => $admin->id]);

    expect($code->club->is($club))->toBeTrue()
        ->and($code->creator->is($admin))->toBeTrue()
        ->and($code->usedBy->is($coach))->toBeTrue()
        ->and($code->used_at)->toBeInstanceOf(DateTimeInterface::class)
        ->and($code->expires_at)->toBeInstanceOf(DateTimeInterface::class);
});

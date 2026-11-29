<?php

use App\Models\Club;
use App\Models\InviteCode;
use App\Models\User;

beforeEach(function () {
    $this->admin = User::factory()->superAdmin()->create(['name' => 'Organisateur']);
    $this->actingAs($this->admin);
});

describe('list', function () {
    it('paginates codes newest first with status, club, creator and coach', function () {
        $club = Club::factory()->create(['name' => 'Atlas Fight', 'city' => 'Marrakech']);
        $old = InviteCode::factory()->for($club)->create(['created_by' => $this->admin->id, 'created_at' => now()->subDays(2)]);
        $coach = User::factory()->coach($club)->create(['name' => 'Hamza Ouali']);
        $used = InviteCode::factory()->for($club)->used($coach)->create(['created_by' => $this->admin->id, 'created_at' => now()->subDay()]);

        $this->getJson('/api/admin/invite-codes')
            ->assertOk()
            ->assertJsonPath('meta.total', 2)
            ->assertJsonPath('data.0.id', $used->id)
            ->assertJsonPath('data.0.status', 'used')
            ->assertJsonPath('data.0.status_label', 'Utilisé')
            ->assertJsonPath('data.0.used_by.name', 'Hamza Ouali')
            ->assertJsonPath('data.0.registration_url', null)
            ->assertJsonPath('data.1.id', $old->id)
            ->assertJsonPath('data.1.status', 'usable')
            ->assertJsonPath('data.1.status_label', 'Disponible')
            ->assertJsonPath('data.1.club', ['id' => $club->id, 'name' => 'Atlas Fight', 'city' => 'Marrakech'])
            ->assertJsonPath('data.1.creator', ['id' => $this->admin->id, 'name' => 'Organisateur'])
            ->assertJsonPath('data.1.registration_url', 'http://localhost:5180/register?code='.$old->code);
    });

    it('filters by status', function (string $status) {
        InviteCode::factory()->create();
        InviteCode::factory()->used()->create();
        InviteCode::factory()->expired()->create();
        InviteCode::factory()->revoked()->create();
        // A used code that was revoked afterwards counts as used only.
        InviteCode::factory()->used()->revoked()->create();

        $response = $this->getJson('/api/admin/invite-codes?status='.$status)->assertOk();

        expect(collect($response->json('data'))->pluck('status')->unique()->all())->toBe([$status])
            ->and($response->json('meta.total'))->toBe($status === 'used' ? 2 : 1);
    })->with(['usable', 'used', 'expired', 'revoked']);

    it('filters by club and searches code, club and coach names', function () {
        $atlas = Club::factory()->create(['name' => 'Atlas Fight']);
        $casa = Club::factory()->create(['name' => 'Casa Kick Team']);
        $atlasCode = InviteCode::factory()->for($atlas)->create(['code' => 'FH-AAAA-2222']);
        $casaCode = InviteCode::factory()->for($casa)->create(['code' => 'FH-BBBB-3333']);
        $usedCode = InviteCode::factory()->for($casa)->used(User::factory()->coach($casa)->create(['name' => 'Salma Idrissi']))->create();

        $ids = fn (string $query) => collect($this->getJson('/api/admin/invite-codes?'.$query)->assertOk()->json('data'))->pluck('id')->sort()->values()->all();

        expect($ids('club_id='.$atlas->id))->toBe([$atlasCode->id])
            ->and($ids('search=bbbb'))->toBe([$casaCode->id])
            ->and($ids('search=atlas'))->toBe([$atlasCode->id])
            ->and($ids('search=Salma'))->toBe([$usedCode->id])
            ->and($ids('search=%25'))->toBe([]);
    });

    it('validates the filters', function () {
        $this->getJson('/api/admin/invite-codes?status=perdu&club_id=999')
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['status', 'club_id']);
    });
});

describe('generation', function () {
    it('generates codes for an existing club', function () {
        $this->freezeSecond();
        $club = Club::factory()->create();

        $response = $this->postJson('/api/admin/invite-codes', [
            'club_id' => $club->id,
            'quantity' => 3,
            'expires_at' => now()->addDays(7)->toDateString(),
        ])->assertCreated()->assertJsonCount(3, 'data');

        expect($response->json('data.*.code'))->each->toMatch(InviteCode::PATTERN)
            ->and($response->json('data.*.status'))->each->toBe('usable')
            ->and($response->json('data.0.registration_url'))->toStartWith('http://localhost:5180/register?code=FH-');

        $codes = InviteCode::query()->where('club_id', $club->id)->get();
        expect($codes)->toHaveCount(3)
            ->and($codes->pluck('created_by')->unique()->all())->toBe([$this->admin->id])
            ->and($codes->first()->expires_at->toDateTimeString())->toBe(now()->addDays(7)->endOfDay()->toDateTimeString());
    });

    it('creates a new club inline and generates codes without expiry', function () {
        $this->postJson('/api/admin/invite-codes', [
            'new_club' => ['name' => '  Riad Boxing ', 'city' => 'Safi'],
            'quantity' => 1,
            'expires_at' => null,
        ])
            ->assertCreated()
            ->assertJsonPath('data.0.club.name', 'Riad Boxing')
            ->assertJsonPath('data.0.club.city', 'Safi')
            ->assertJsonPath('data.0.expires_at', null)
            ->assertJsonPath('data.0.used_by', null);

        $club = Club::query()->where('name', 'Riad Boxing')->sole();
        expect($club->slug)->toBe('riad-boxing')
            ->and($club->inviteCodes()->count())->toBe(1);
    });

    it('refuses a new club that already exists in the same city', function () {
        Club::factory()->create(['name' => 'Atlas Fight', 'city' => 'Marrakech']);

        $this->postJson('/api/admin/invite-codes', [
            'new_club' => ['name' => 'Atlas Fight', 'city' => 'Marrakech'],
            'quantity' => 1,
        ])->assertUnprocessable()->assertJsonValidationErrors([
            'new_club.name' => 'Ce club existe déjà dans cette ville : choisissez-le dans la liste.',
        ]);
    });

    it('validates the generation request in French', function (array $payload, array $errors) {
        $this->postJson('/api/admin/invite-codes', $payload)
            ->assertUnprocessable()
            ->assertJsonValidationErrors($errors);

        expect(InviteCode::query()->count())->toBe(0);
    })->with([
        'no club' => [['quantity' => 1], ['club_id' => 'Choisissez un club ou créez-en un nouveau.']],
        'both clubs' => [['club_id' => 1, 'new_club' => ['name' => 'X Club', 'city' => 'Fès'], 'quantity' => 1], ['club_id']],
        'unknown club' => [['club_id' => 999, 'quantity' => 1], ['club_id']],
        'new club without city' => [['new_club' => ['name' => 'Riad Boxing'], 'quantity' => 1], ['new_club.city' => 'Le champ ville est obligatoire quand nouveau club est présent.']],
        'too many codes' => [['new_club' => ['name' => 'Riad Boxing', 'city' => 'Safi'], 'quantity' => 21], ['quantity' => 'La valeur de nombre de codes ne peut pas être supérieure à 20.']],
        'no codes' => [['new_club' => ['name' => 'Riad Boxing', 'city' => 'Safi'], 'quantity' => 0], ['quantity']],
        'past expiry' => [['new_club' => ['name' => 'Riad Boxing', 'city' => 'Safi'], 'quantity' => 1, 'expires_at' => '2020-01-01'], ['expires_at' => 'La date d’expiration doit être aujourd’hui ou plus tard.']],
    ]);

    it('never creates the club when the codes are invalid', function () {
        $this->postJson('/api/admin/invite-codes', ['new_club' => ['name' => 'Riad Boxing', 'city' => 'Safi'], 'quantity' => 50])
            ->assertUnprocessable();

        expect(Club::query()->where('name', 'Riad Boxing')->exists())->toBeFalse();
    });
});

describe('revocation', function () {
    it('revokes a usable code', function () {
        $code = InviteCode::factory()->create();

        $this->postJson("/api/admin/invite-codes/{$code->id}/revoke")
            ->assertOk()
            ->assertJsonPath('data.status', 'revoked')
            ->assertJsonPath('data.status_label', 'Révoqué');

        expect($code->fresh()->revoked_at)->not->toBeNull()
            ->and($code->fresh()->isUsable())->toBeFalse();
    });

    it('refuses to revoke a code that is no longer usable', function (Closure $makeCode) {
        $code = $makeCode();
        $revokedAt = $code->revoked_at;

        $this->postJson("/api/admin/invite-codes/{$code->id}/revoke")
            ->assertConflict()
            ->assertJsonPath('message', 'Seul un code encore disponible peut être révoqué.');

        expect($code->fresh()->revoked_at?->toDateTimeString())->toBe($revokedAt?->toDateTimeString());
    })->with([
        'used' => [fn () => InviteCode::factory()->used()->create()],
        'expired' => [fn () => InviteCode::factory()->expired()->create()],
        'revoked' => [fn () => InviteCode::factory()->revoked()->create()],
    ]);

    it('answers 404 for an unknown code', function () {
        $this->postJson('/api/admin/invite-codes/999/revoke')->assertNotFound();
    });
});

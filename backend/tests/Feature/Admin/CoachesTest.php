<?php

use App\Http\Middleware\EnsureAccountIsActive;
use App\Models\Club;
use App\Models\User;
use Illuminate\Support\Facades\DB;

beforeEach(function () {
    $this->admin = User::factory()->superAdmin()->create();
});

it('paginates coaches by name, with search, club and status filters', function () {
    $atlas = Club::factory()->create();
    $hamza = User::factory()->coach($atlas)->create(['name' => 'Hamza Ouali', 'email' => 'hamza@atlas.ma']);
    $sara = User::factory()->coach()->create(['name' => 'Sara Bennani', 'deactivated_at' => now()]);

    $names = fn (string $query = '') => $this->actingAs($this->admin)->getJson("/api/admin/coaches{$query}")->assertOk()->json('data.*.name');

    expect($names())->toBe(['Hamza Ouali', 'Sara Bennani'])
        ->and($names('?search=atlas.ma'))->toBe(['Hamza Ouali'])
        ->and($names("?club_id={$atlas->id}"))->toBe(['Hamza Ouali'])
        ->and($names('?status=active'))->toBe(['Hamza Ouali'])
        ->and($names('?status=deactivated'))->toBe(['Sara Bennani']);

    $this->actingAs($this->admin)->getJson('/api/admin/coaches?status=deactivated')
        ->assertJsonPath('data.0.club.id', $sara->club_id)
        ->assertJsonPath('data.0.deactivated_at', fn (?string $date) => $date !== null);
});

it('deactivates a coach and reactivates them', function () {
    $coach = User::factory()->coach()->create();

    $this->actingAs($this->admin)
        ->postJson("/api/admin/coaches/{$coach->id}/deactivate")
        ->assertOk()
        ->assertJsonPath('data.deactivated_at', fn (?string $date) => $date !== null);
    expect($coach->fresh()->isDeactivated())->toBeTrue();

    $this->actingAs($this->admin)->postJson("/api/admin/coaches/{$coach->id}/deactivate")
        ->assertConflict()
        ->assertJsonPath('message', 'Ce compte est déjà désactivé.');

    $this->actingAs($this->admin)
        ->postJson("/api/admin/coaches/{$coach->id}/reactivate")
        ->assertOk()
        ->assertJsonPath('data.deactivated_at', null);
    expect($coach->fresh()->isDeactivated())->toBeFalse();

    $this->actingAs($this->admin)->postJson("/api/admin/coaches/{$coach->id}/reactivate")
        ->assertConflict()
        ->assertJsonPath('message', 'Ce compte est déjà actif.');
});

it('answers 404 for a user who is not a coach', function () {
    $otherAdmin = User::factory()->superAdmin()->create();

    $this->actingAs($this->admin)->postJson("/api/admin/coaches/{$otherAdmin->id}/deactivate")->assertNotFound();
    expect($otherAdmin->fresh()->isDeactivated())->toBeFalse();
});

it('ends the stored sessions and the remember-me token of the deactivated coach', function () {
    config(['session.driver' => 'database']);
    $coach = User::factory()->coach()->create(['remember_token' => 'ancien-jeton']);
    $other = User::factory()->coach()->create();
    foreach ([$coach, $other] as $index => $user) {
        DB::table('sessions')->insert([
            'id' => "session-{$index}",
            'user_id' => $user->id,
            'payload' => '',
            'last_activity' => now()->timestamp,
        ]);
    }

    $this->actingAs($this->admin)->postJson("/api/admin/coaches/{$coach->id}/deactivate")->assertOk();

    expect(DB::table('sessions')->where('user_id', $coach->id)->exists())->toBeFalse()
        ->and(DB::table('sessions')->where('user_id', $other->id)->exists())->toBeTrue()
        ->and($coach->fresh()->getRememberToken())->not->toBe('ancien-jeton');
});

describe('deactivated account', function () {
    beforeEach(function () {
        $this->fromSpa();
    });

    it('refuses the login with a French 403, only with the right password', function () {
        User::factory()->coach()->create(['email' => 'coach@club.ma', 'deactivated_at' => now()]);

        $this->postJson('/api/auth/login', ['email' => 'coach@club.ma', 'password' => 'mauvais'])
            ->assertUnprocessable();

        $this->postJson('/api/auth/login', ['email' => 'coach@club.ma', 'password' => 'password'])
            ->assertForbidden()
            ->assertJsonPath('message', EnsureAccountIsActive::MESSAGE);

        $this->assertGuest('web');
    });

    it('signs a deactivated coach out on their next request', function () {
        $coach = User::factory()->coach()->create(['email' => 'coach@club.ma']);
        $this->postJson('/api/auth/login', ['email' => 'coach@club.ma', 'password' => 'password'])->assertOk();
        $this->getJson('/api/auth/me')->assertOk();

        $coach->deactivate();
        $this->app['auth']->forgetGuards();

        $this->getJson('/api/fighters')
            ->assertUnauthorized()
            ->assertJsonPath('message', 'Compte désactivé, contactez l’organisateur.');
        $this->assertGuest('web');
        $this->getJson('/api/auth/me')->assertUnauthorized();
    });

    it('lets a reactivated coach sign in again', function () {
        $coach = User::factory()->coach()->create(['email' => 'coach@club.ma', 'deactivated_at' => now()]);
        $coach->reactivate();

        $this->postJson('/api/auth/login', ['email' => 'coach@club.ma', 'password' => 'password'])->assertOk();
    });
});

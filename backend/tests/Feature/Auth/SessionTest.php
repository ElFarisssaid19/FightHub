<?php

use App\Models\User;

beforeEach(function () {
    $this->fromSpa();
});

it('returns 401 on /me when signed out', function () {
    $this->getJson('/api/auth/me')
        ->assertUnauthorized()
        ->assertExactJson(['message' => 'Non authentifié.']);
});

it('returns the current coach with role label and club', function () {
    $coach = User::factory()->coach()->create();

    $this->actingAs($coach)
        ->getJson('/api/auth/me')
        ->assertOk()
        ->assertJson(['data' => [
            'id' => $coach->id,
            'name' => $coach->name,
            'email' => $coach->email,
            'phone' => $coach->phone,
            'role' => 'coach',
            'role_label' => 'Coach',
            'club' => [
                'id' => $coach->club->id,
                'name' => $coach->club->name,
                'city' => $coach->club->city,
            ],
        ]]);
});

it('returns the super admin without a club', function () {
    $admin = User::factory()->superAdmin()->create();

    $this->actingAs($admin)
        ->getJson('/api/auth/me')
        ->assertOk()
        ->assertJsonPath('data.role', 'super_admin')
        ->assertJsonPath('data.role_label', 'Super administrateur')
        ->assertJsonPath('data.club', null);
});

it('signs the user out and invalidates the session', function () {
    $coach = User::factory()->create(['email' => 'coach@club.ma']);
    $this->postJson('/api/auth/login', ['email' => 'coach@club.ma', 'password' => 'password'])->assertOk();
    $token = session()->token();

    $this->postJson('/api/auth/logout')->assertNoContent();

    $this->assertGuest('web');
    expect(session()->token())->not->toBe($token);
    expect($coach->fresh())->not->toBeNull();
});

it('refuses logout when signed out', function () {
    $this->postJson('/api/auth/logout')->assertUnauthorized();
});

<?php

use App\Models\User;

beforeEach(function () {
    $this->fromSpa();
});

it('signs a user in and returns them with role and club', function () {
    $coach = User::factory()->coach()->create(['email' => 'coach@club.ma']);

    $this->postJson('/api/auth/login', ['email' => 'coach@club.ma', 'password' => 'password'])
        ->assertOk()
        ->assertJsonPath('data.id', $coach->id)
        ->assertJsonPath('data.role', 'coach')
        ->assertJsonPath('data.role_label', 'Coach')
        ->assertJsonPath('data.club.id', $coach->club_id)
        ->assertJsonMissingPath('data.password');

    $this->assertAuthenticatedAs($coach, 'web');
});

it('sets the remember-me cookie when asked to', function () {
    User::factory()->create(['email' => 'coach@club.ma']);

    $response = $this->postJson('/api/auth/login', [
        'email' => 'coach@club.ma',
        'password' => 'password',
        'remember' => true,
    ])->assertOk();

    expect(collect($response->headers->getCookies())->map->getName())
        ->toContain(auth()->guard('web')->getRecallerName());
});

it('refuses a wrong password with a French error', function () {
    User::factory()->create(['email' => 'coach@club.ma']);

    $this->postJson('/api/auth/login', ['email' => 'coach@club.ma', 'password' => 'mauvais'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['email' => 'Ces identifiants ne correspondent pas à nos enregistrements.']);

    $this->assertGuest('web');
});

it('validates the fields in French', function () {
    $this->postJson('/api/auth/login', ['email' => 'pas-un-email'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors([
            'email' => 'Le champ adresse e-mail doit être une adresse e-mail valide.',
            'password' => 'Le champ mot de passe est obligatoire.',
        ]);
});

it('limits login attempts to 5 per minute for an e-mail and IP', function () {
    User::factory()->create(['email' => 'coach@club.ma']);

    foreach (range(1, 5) as $attempt) {
        $this->postJson('/api/auth/login', ['email' => 'coach@club.ma', 'password' => 'mauvais'])
            ->assertUnprocessable();
    }

    $this->postJson('/api/auth/login', ['email' => 'coach@club.ma', 'password' => 'password'])
        ->assertTooManyRequests()
        ->assertHeader('Retry-After')
        ->assertJsonPath('message', fn (string $message) => str_starts_with($message, 'Tentatives de connexion trop nombreuses.'));

    $this->postJson('/api/auth/login', ['email' => 'autre@club.ma', 'password' => 'mauvais'])
        ->assertUnprocessable();
});

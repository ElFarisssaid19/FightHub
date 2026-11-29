<?php

use App\Enums\UserRole;
use App\Models\Club;
use App\Models\User;
use Illuminate\Support\Facades\Hash;

beforeEach(function () {
    $this->fromSpa();
});

it('updates the name, e-mail and phone', function () {
    $coach = User::factory()->coach()->create();

    $this->actingAs($coach)
        ->putJson('/api/profile', ['name' => 'Hamza Ouali', 'email' => 'hamza@atlas.ma', 'phone' => '0612-345-678'])
        ->assertOk()
        ->assertJsonPath('data.name', 'Hamza Ouali')
        ->assertJsonPath('data.email', 'hamza@atlas.ma')
        ->assertJsonPath('data.phone', '0612345678');

    expect($coach->fresh())->name->toBe('Hamza Ouali')->email->toBe('hamza@atlas.ma');
});

it('never changes the role or the club', function () {
    $coach = User::factory()->coach()->create();
    $clubId = $coach->club_id;

    $this->actingAs($coach)
        ->putJson('/api/profile', [
            'name' => 'Hamza Ouali',
            'email' => $coach->email,
            'phone' => $coach->phone,
            'role' => 'super_admin',
            'club_id' => Club::factory()->create()->id,
        ])
        ->assertOk();

    expect($coach->fresh())->role->toBe(UserRole::Coach)->club_id->toBe($clubId);
});

it('refuses an e-mail used by another account', function () {
    User::factory()->create(['email' => 'pris@atlas.ma']);
    $coach = User::factory()->coach()->create();

    $this->actingAs($coach)
        ->putJson('/api/profile', ['name' => $coach->name, 'email' => 'pris@atlas.ma', 'phone' => $coach->phone])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['email' => 'Un autre compte utilise déjà cette adresse e-mail.']);
});

it('requires a phone for a coach but not for the super admin', function () {
    $coach = User::factory()->coach()->create();
    $admin = User::factory()->superAdmin()->create(['phone' => null]);

    $this->actingAs($coach)
        ->putJson('/api/profile', ['name' => $coach->name, 'email' => $coach->email, 'phone' => ''])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['phone' => 'Le champ téléphone est obligatoire.']);

    $this->actingAs($admin)
        ->putJson('/api/profile', ['name' => 'Organisateur', 'email' => $admin->email, 'phone' => ''])
        ->assertOk()
        ->assertJsonPath('data.phone', null);
});

it('changes the password after checking the current one', function () {
    $coach = User::factory()->create();

    $this->actingAs($coach)
        ->putJson('/api/profile/password', [
            'current_password' => 'password',
            'password' => 'nouveau123',
            'password_confirmation' => 'nouveau123',
        ])
        ->assertOk()
        ->assertJsonPath('message', 'Votre mot de passe a été modifié.');

    expect(Hash::check('nouveau123', $coach->fresh()->password))->toBeTrue();
});

it('refuses a wrong current password or a weak new one', function () {
    $coach = User::factory()->create();

    $this->actingAs($coach)
        ->putJson('/api/profile/password', [
            'current_password' => 'mauvais',
            'password' => 'abcdefgh',
            'password_confirmation' => 'abcdefgh',
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors([
            'current_password' => 'Le mot de passe actuel est incorrect.',
            'password' => 'Le champ nouveau mot de passe doit contenir au moins un chiffre.',
        ]);

    expect(Hash::check('password', $coach->fresh()->password))->toBeTrue();
});

it('requires authentication', function () {
    $this->putJson('/api/profile', [])->assertUnauthorized();
    $this->putJson('/api/profile/password', [])->assertUnauthorized();
});

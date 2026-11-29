<?php

use App\Models\User;
use App\Notifications\ResetPasswordNotification;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Password;

$genericMessage = 'Si un compte existe avec cette adresse, un lien de réinitialisation vient d’y être envoyé.';

it('sends a French reset e-mail whose link opens the SPA', function () use ($genericMessage) {
    Notification::fake();
    $user = User::factory()->create(['email' => 'coach@club.ma', 'name' => 'Hamza Ouali']);

    $this->postJson('/api/auth/forgot-password', ['email' => 'coach@club.ma'])
        ->assertOk()
        ->assertExactJson(['message' => $genericMessage]);

    Notification::assertSentTo($user, ResetPasswordNotification::class, function (ResetPasswordNotification $notification) use ($user) {
        $mail = $notification->toMail($user);

        return $mail->subject === 'Réinitialisation de votre mot de passe FightHub'
            && $mail->greeting === 'Bonjour Hamza Ouali,'
            && $mail->actionUrl === 'http://localhost:5180/reset-password?token='.$notification->token.'&email=coach%40club.ma';
    });
});

it('answers the same way for an unknown e-mail', function () use ($genericMessage) {
    Notification::fake();

    $this->postJson('/api/auth/forgot-password', ['email' => 'inconnu@club.ma'])
        ->assertOk()
        ->assertExactJson(['message' => $genericMessage]);

    Notification::assertNothingSent();
});

it('answers the same way when the broker throttles a second request', function () use ($genericMessage) {
    Notification::fake();
    User::factory()->create(['email' => 'coach@club.ma']);

    $this->postJson('/api/auth/forgot-password', ['email' => 'coach@club.ma'])->assertOk();
    $this->postJson('/api/auth/forgot-password', ['email' => 'coach@club.ma'])
        ->assertOk()
        ->assertExactJson(['message' => $genericMessage]);

    Notification::assertCount(1);
});

it('limits reset requests per e-mail and IP', function () {
    Notification::fake();

    foreach (range(1, 5) as $attempt) {
        $this->postJson('/api/auth/forgot-password', ['email' => 'inconnu@club.ma'])->assertOk();
    }

    $this->postJson('/api/auth/forgot-password', ['email' => 'inconnu@club.ma'])->assertTooManyRequests();
});

it('resets the password with a valid token', function () {
    $user = User::factory()->create(['email' => 'coach@club.ma']);
    $token = Password::createToken($user);

    $this->postJson('/api/auth/reset-password', [
        'token' => $token,
        'email' => 'coach@club.ma',
        'password' => 'nouveau123',
        'password_confirmation' => 'nouveau123',
    ])->assertOk()->assertJsonPath('message', 'Votre mot de passe a été réinitialisé. Vous pouvez vous connecter.');

    expect(Hash::check('nouveau123', $user->fresh()->password))->toBeTrue();
});

it('refuses an invalid token without revealing the account', function (string $email) {
    User::factory()->create(['email' => 'coach@club.ma']);

    $this->postJson('/api/auth/reset-password', [
        'token' => 'faux-jeton',
        'email' => $email,
        'password' => 'nouveau123',
        'password_confirmation' => 'nouveau123',
    ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['email' => 'Ce lien de réinitialisation n’est pas valide ou a expiré. Demandez un nouveau lien.']);
})->with(['existing account' => 'coach@club.ma', 'unknown account' => 'inconnu@club.ma']);

it('validates the new password', function () {
    $this->postJson('/api/auth/reset-password', [
        'token' => 'jeton',
        'email' => 'coach@club.ma',
        'password' => 'abc',
        'password_confirmation' => 'abd',
    ])->assertUnprocessable()->assertJsonValidationErrors(['password']);
});

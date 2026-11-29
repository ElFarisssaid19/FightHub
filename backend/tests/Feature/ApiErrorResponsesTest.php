<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Route;

beforeEach(function () {
    Route::middleware('api')->prefix('api/_test')->group(function () {
        Route::post('/validation', fn (Request $request) => $request->validate([
            'email' => ['required', 'email'],
        ]));
        Route::get('/forbidden', fn () => Gate::authorize('manage-tournaments'));
        Route::get('/server-error', fn () => throw new RuntimeException('Boom'));
    });
});

it('renders validation errors as JSON in French', function () {
    $this->post('/api/_test/validation')
        ->assertUnprocessable()
        ->assertHeader('Content-Type', 'application/json')
        ->assertJsonStructure(['message', 'errors' => ['email']])
        ->assertJsonPath('errors.email.0', fn (string $message) => str_contains($message, 'obligatoire'));
});

it('renders 401 as JSON even without an Accept header', function () {
    $this->get('/api/auth/me')
        ->assertUnauthorized()
        ->assertHeader('Content-Type', 'application/json')
        ->assertExactJson(['message' => 'Non authentifié.']);
});

it('renders 403 as JSON', function () {
    $this->get('/api/_test/forbidden')
        ->assertForbidden()
        ->assertHeader('Content-Type', 'application/json')
        ->assertJsonPath('message', "Cette action n'est pas autorisée.");
});

it('renders 404 as JSON without leaking the route path', function () {
    $this->get('/api/does-not-exist')
        ->assertNotFound()
        ->assertHeader('Content-Type', 'application/json')
        ->assertExactJson(['message' => 'Non trouvé']);
});

it('keeps custom 404 messages', function () {
    Route::middleware('api')->get('/api/_test/custom-404', fn () => abort(404, 'Combattant introuvable.'));

    $this->get('/api/_test/custom-404')
        ->assertNotFound()
        ->assertJsonPath('message', 'Combattant introuvable.');
});

it('renders 405 as JSON', function () {
    $this->post('/api/health')
        ->assertMethodNotAllowed()
        ->assertHeader('Content-Type', 'application/json')
        ->assertJsonPath('message', fn (string $message) => $message !== '');
});

it('renders 500 as JSON without exposing details when debug is off', function () {
    config(['app.debug' => false]);

    $this->get('/api/_test/server-error')
        ->assertInternalServerError()
        ->assertHeader('Content-Type', 'application/json')
        ->assertExactJson(['message' => 'Erreur serveur']);
});

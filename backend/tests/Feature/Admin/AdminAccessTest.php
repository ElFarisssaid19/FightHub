<?php

use App\Models\Club;
use App\Models\InviteCode;
use App\Models\User;

/*
 * Every admin endpoint: [method, URI factory].
 */
dataset('admin endpoints', [
    'stats' => ['get', fn () => '/api/admin/stats'],
    'club options' => ['get', fn () => '/api/admin/clubs/options'],
    'code list' => ['get', fn () => '/api/admin/invite-codes'],
    'code generation' => ['post', fn () => '/api/admin/invite-codes'],
    'code revocation' => ['post', fn () => '/api/admin/invite-codes/'.InviteCode::factory()->create()->id.'/revoke'],
]);

it('refuses a coach with a French 403', function (string $method, Closure $uri) {
    $coach = User::factory()->coach()->create();

    $this->actingAs($coach)
        ->json($method, $uri(), ['club_id' => 1, 'quantity' => 1])
        ->assertForbidden()
        ->assertJsonPath('message', 'Cette action est réservée au super administrateur.');
})->with('admin endpoints');

it('refuses a guest with a 401', function (string $method, Closure $uri) {
    $this->json($method, $uri())->assertUnauthorized();
})->with('admin endpoints');

it('lets the super admin in', function (string $method, Closure $uri) {
    $admin = User::factory()->superAdmin()->create();

    $response = $this->actingAs($admin)->json($method, $uri(), ['new_club' => ['name' => 'Riad Boxing', 'city' => 'Safi'], 'quantity' => 1]);

    expect($response->status())->toBeIn([200, 201]);
})->with('admin endpoints');

it('lists clubs as select options', function () {
    $admin = User::factory()->superAdmin()->create();
    $clubs = collect([['Zitoun Gym', 'Meknès'], ['Atlas Fight', 'Marrakech']])
        ->map(fn (array $club) => Club::factory()->create(['name' => $club[0], 'city' => $club[1]]));

    $this->actingAs($admin)
        ->getJson('/api/admin/clubs/options')
        ->assertOk()
        ->assertExactJson(['data' => [
            ['id' => $clubs[1]->id, 'name' => 'Atlas Fight', 'city' => 'Marrakech'],
            ['id' => $clubs[0]->id, 'name' => 'Zitoun Gym', 'city' => 'Meknès'],
        ]]);
});

<?php

use App\Models\Club;
use App\Models\Fighter;
use App\Models\User;

/*
 * Every fighter endpoint that targets one fighter: [method, URI factory, payload].
 */
dataset('fighter endpoints', [
    'show' => ['get', fn (Fighter $fighter) => "/api/fighters/{$fighter->id}"],
    'update' => ['put', fn (Fighter $fighter) => "/api/fighters/{$fighter->id}"],
    'photo' => ['post', fn (Fighter $fighter) => "/api/fighters/{$fighter->id}/photo"],
    'archive' => ['delete', fn (Fighter $fighter) => "/api/fighters/{$fighter->id}"],
    'restore' => ['post', fn (Fighter $fighter) => "/api/fighters/{$fighter->id}/restore"],
    'registrations' => ['get', fn (Fighter $fighter) => "/api/fighters/{$fighter->id}/registrations"],
]);

it('hides the fighters of another club from a coach with a 404', function (string $method, Closure $uri) {
    $coach = User::factory()->coach()->create();
    $otherFighter = Fighter::factory()->create();

    $this->actingAs($coach)
        ->json($method, $uri($otherFighter), validFighterPayload())
        ->assertNotFound()
        ->assertJsonPath('message', 'Non trouvé');

    expect($otherFighter->fresh())->not->toBeNull()->and($otherFighter->fresh()->trashed())->toBeFalse();
})->with('fighter endpoints');

it('hides archived fighters of another club from a coach too', function () {
    $coach = User::factory()->coach()->create();
    $otherFighter = Fighter::factory()->create();
    $otherFighter->delete();

    $this->actingAs($coach)->getJson("/api/fighters/{$otherFighter->id}")->assertNotFound();
    $this->actingAs($coach)->postJson("/api/fighters/{$otherFighter->id}/restore")->assertNotFound();
});

it('lets a coach reach the fighters of their own club', function () {
    $coach = User::factory()->coach()->create();
    $fighter = Fighter::factory()->for($coach->club)->create();

    $this->actingAs($coach)->getJson("/api/fighters/{$fighter->id}")->assertOk()->assertJsonPath('data.id', $fighter->id);
    $this->actingAs($coach)->putJson("/api/fighters/{$fighter->id}", validFighterPayload())->assertOk();
    $this->actingAs($coach)->getJson("/api/fighters/{$fighter->id}/registrations")->assertOk();
    $this->actingAs($coach)->deleteJson("/api/fighters/{$fighter->id}")->assertOk();
    $this->actingAs($coach)->postJson("/api/fighters/{$fighter->id}/restore")->assertOk();
});

it('lets the super admin reach every fighter', function () {
    $admin = User::factory()->superAdmin()->create();
    $fighter = Fighter::factory()->create();

    $this->actingAs($admin)->getJson("/api/fighters/{$fighter->id}")->assertOk();
    $this->actingAs($admin)->putJson("/api/fighters/{$fighter->id}", validFighterPayload())->assertOk();
    $this->actingAs($admin)->deleteJson("/api/fighters/{$fighter->id}")->assertOk();
    $this->actingAs($admin)->postJson("/api/fighters/{$fighter->id}/restore")->assertOk();
});

it('lists only the coach’s own fighters, even with another club_id', function () {
    $coach = User::factory()->coach()->create();
    $own = Fighter::factory()->for($coach->club)->count(2)->create();
    $other = Fighter::factory()->create();

    $ids = $this->actingAs($coach)
        ->getJson("/api/fighters?club_id={$other->club_id}")
        ->assertOk()
        ->json('data.*.id');

    expect($ids)->toEqualCanonicalizing($own->pluck('id')->all());
});

it('always creates a coach’s fighter in the coach’s club, ignoring club_id', function () {
    $coach = User::factory()->coach()->create();
    $otherClub = Club::factory()->create();

    $response = $this->actingAs($coach)
        ->postJson('/api/fighters', validFighterPayload(['club_id' => $otherClub->id]))
        ->assertCreated()
        ->assertJsonPath('data.club.id', $coach->club_id);

    expect(Fighter::find($response->json('data.id'))->club_id)->toBe($coach->club_id)
        ->and($otherClub->fighters()->count())->toBe(0);
});

it('never moves a coach’s fighter to another club on update', function () {
    $coach = User::factory()->coach()->create();
    $fighter = Fighter::factory()->for($coach->club)->create();
    $otherClub = Club::factory()->create();

    $this->actingAs($coach)
        ->putJson("/api/fighters/{$fighter->id}", validFighterPayload(['club_id' => $otherClub->id]))
        ->assertOk();

    expect($fighter->fresh()->club_id)->toBe($coach->club_id);
});

it('requires the super admin to choose the club, and may move a fighter', function () {
    $admin = User::factory()->superAdmin()->create();
    $club = Club::factory()->create();

    $this->actingAs($admin)
        ->postJson('/api/fighters', validFighterPayload())
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['club_id' => 'Choisissez le club du combattant.']);

    $id = $this->actingAs($admin)
        ->postJson('/api/fighters', validFighterPayload(['club_id' => $club->id]))
        ->assertCreated()
        ->assertJsonPath('data.club.id', $club->id)
        ->json('data.id');

    $newClub = Club::factory()->create();
    $this->actingAs($admin)
        ->putJson("/api/fighters/{$id}", validFighterPayload(['club_id' => $newClub->id]))
        ->assertOk()
        ->assertJsonPath('data.club.id', $newClub->id);
});

it('refuses guests', function () {
    $fighter = Fighter::factory()->create();

    $this->getJson('/api/fighters')->assertUnauthorized();
    $this->getJson("/api/fighters/{$fighter->id}")->assertUnauthorized();
    $this->postJson('/api/fighters', validFighterPayload())->assertUnauthorized();
});

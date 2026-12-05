<?php

use App\Enums\FighterLevel;
use App\Models\Club;
use App\Models\Fighter;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

beforeEach(function () {
    $this->club = Club::factory()->create(['name' => 'Atlas Fight Club', 'city' => 'Marrakech', 'phone' => null]);
    $this->coach = User::factory()->coach($this->club)->create(['name' => 'Youssef El Amrani']);
});

it('shows the coach’s club with its coaches and counts', function () {
    User::factory()->coach($this->club)->create(['name' => 'Amine Tazi']);
    Fighter::factory()->for($this->club)->count(2)->create();

    $this->actingAs($this->coach)
        ->getJson('/api/my-club')
        ->assertOk()
        ->assertJsonPath('data.name', 'Atlas Fight Club')
        ->assertJsonPath('data.coaches.*.name', ['Amine Tazi', 'Youssef El Amrani'])
        ->assertJsonPath('data.counts.coaches', 2)
        ->assertJsonPath('data.counts.fighters', 2);
});

it('lets the coach change the phone only', function () {
    $this->actingAs($this->coach)
        ->putJson('/api/my-club', ['phone' => '06 61 22 33 44', 'name' => 'Autre nom', 'city' => 'Rabat'])
        ->assertOk()
        ->assertJsonPath('data.phone', '0661223344')
        ->assertJsonPath('data.name', 'Atlas Fight Club')
        ->assertJsonPath('data.city', 'Marrakech');

    $this->actingAs($this->coach)
        ->putJson('/api/my-club', ['phone' => '12345'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['phone' => 'Le numéro de téléphone doit être un numéro marocain valide (exemple : 06 12 34 56 78).']);

    $this->actingAs($this->coach)->putJson('/api/my-club', ['phone' => null])->assertOk()->assertJsonPath('data.phone', null);
});

it('lets the coach replace the logo', function () {
    Storage::fake('public');

    $this->actingAs($this->coach)
        ->post('/api/my-club/logo', ['logo' => UploadedFile::fake()->image('logo.jpg', 600, 600)], ['Accept' => 'application/json'])
        ->assertOk()
        ->assertJsonPath('data.logo_url', fn (string $url) => str_ends_with($url, '.webp'));

    Storage::disk('public')->assertExists($this->club->fresh()->logo_path);
});

it('counts the fighters by sex, level and age group', function () {
    Fighter::factory()->for($this->club)->male()->aged(10)->beginner()->create();
    Fighter::factory()->for($this->club)->female()->aged(14)->level(FighterLevel::Intermediate)->create();
    Fighter::factory()->for($this->club)->male()->aged(25)->advanced()->create();
    Fighter::factory()->for($this->club)->male()->aged(7)->beginner()->create();
    Fighter::factory()->for($this->club)->female()->aged(30)->create()->delete();
    Fighter::factory()->aged(20)->create();

    $response = $this->actingAs($this->coach)->getJson('/api/my-club/stats')->assertOk();

    $response->assertJsonPath('data.active', 4)
        ->assertJsonPath('data.archived', 1)
        ->assertJsonPath('data.by_sex', [
            ['value' => 'male', 'label' => 'Masculin', 'count' => 3],
            ['value' => 'female', 'label' => 'Féminin', 'count' => 1],
        ])
        ->assertJsonPath('data.by_level.*.count', [2, 1, 1]);

    $groups = collect($response->json('data.by_age_group'))->pluck('count', 'key');
    expect($groups->all())->toBe([
        'benjamins' => 1,
        'minimes' => 0,
        'cadets' => 1,
        'juniors' => 0,
        'seniors' => 1,
        'veterans' => 0,
        'other' => 1,
    ]);
    $response->assertJsonPath('data.by_age_group.0', ['key' => 'benjamins', 'label' => 'Benjamins', 'age_min' => 10, 'age_max' => 11, 'count' => 1]);
});

it('is reserved to coaches', function (string $method, string $uri) {
    $admin = User::factory()->superAdmin()->create();

    $this->actingAs($admin)->json($method, $uri)->assertForbidden();
})->with([
    ['get', '/api/my-club'],
    ['put', '/api/my-club'],
    ['post', '/api/my-club/logo'],
    ['get', '/api/my-club/stats'],
]);

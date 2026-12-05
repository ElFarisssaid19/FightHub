<?php

use App\Enums\FighterLevel;
use App\Models\Club;
use App\Models\Fighter;
use App\Models\User;

beforeEach(function () {
    $this->admin = User::factory()->superAdmin()->create();
});

/**
 * Ids returned by the list for the given query string.
 *
 * @return list<int>
 */
function listedIds(string $query = ''): array
{
    return test()->actingAs(test()->admin)->getJson("/api/fighters{$query}")->assertOk()->json('data.*.id');
}

it('paginates fighters with the full resource', function () {
    $club = Club::factory()->create(['name' => 'Atlas Fight Club', 'city' => 'Marrakech']);
    $fighter = Fighter::factory()->for($club)->male()->aged(20)->create([
        'first_name' => 'Yassine',
        'last_name' => 'El Amrani',
        'weight_kg' => '62.50',
        'height_cm' => 175,
        'level' => FighterLevel::Intermediate,
        'license_number' => 'LIC-001',
        'wins' => 12,
        'losses' => 3,
        'draws' => 1,
    ]);

    $this->actingAs($this->admin)
        ->getJson('/api/fighters')
        ->assertOk()
        ->assertJsonPath('meta.total', 1)
        ->assertJsonPath('meta.per_page', 12)
        ->assertJson(['data' => [[
            'id' => $fighter->id,
            'first_name' => 'Yassine',
            'last_name' => 'El Amrani',
            'full_name' => 'Yassine El Amrani',
            'birth_date' => $fighter->birth_date->toDateString(),
            'age' => 20,
            'sex' => 'male',
            'sex_label' => 'Masculin',
            'weight_kg' => 62.5,
            'height_cm' => 175,
            'level' => 'intermediate',
            'level_label' => 'Intermédiaire',
            'license_number' => 'LIC-001',
            'photo_url' => null,
            'photo_thumb_url' => null,
            'record' => ['wins' => 12, 'losses' => 3, 'draws' => 1, 'text' => '12-3-1'],
            'club' => ['id' => $club->id, 'name' => 'Atlas Fight Club', 'city' => 'Marrakech', 'logo_url' => null],
            'archived_at' => null,
        ]]]);
});

it('searches by name and license number', function () {
    $yassine = Fighter::factory()->create(['first_name' => 'Yassine', 'last_name' => 'Amrani', 'license_number' => 'LIC-111']);
    $karim = Fighter::factory()->create(['first_name' => 'Karim', 'last_name' => 'Benali', 'license_number' => 'LIC-222']);

    expect(listedIds('?search=yass'))->toBe([$yassine->id])
        ->and(listedIds('?search=Karim%20Benali'))->toBe([$karim->id])
        ->and(listedIds('?search=LIC-222'))->toBe([$karim->id]);
});

it('filters by sex, level, age range, weight range and club', function () {
    $club = Club::factory()->create();
    $girl = Fighter::factory()->for($club)->female()->aged(12)->beginner()->create(['weight_kg' => '40.00']);
    $man = Fighter::factory()->male()->aged(25)->advanced()->create(['weight_kg' => '75.00']);
    $veteran = Fighter::factory()->male()->aged(45)->advanced()->create(['weight_kg' => '90.00']);

    expect(listedIds('?sex=female'))->toBe([$girl->id])
        ->and(listedIds('?level=advanced'))->toEqualCanonicalizing([$man->id, $veteran->id])
        ->and(listedIds('?age_min=12&age_max=12'))->toBe([$girl->id])
        ->and(listedIds('?age_min=20&age_max=44'))->toBe([$man->id])
        ->and(listedIds('?age_min=45'))->toBe([$veteran->id])
        ->and(listedIds('?weight_min=70&weight_max=80'))->toBe([$man->id])
        ->and(listedIds('?weight_min=75,5'))->toBe([$veteran->id])
        ->and(listedIds("?club_id={$club->id}"))->toBe([$girl->id]);
});

it('lists active fighters by default and archived ones on demand', function () {
    $active = Fighter::factory()->create();
    $archived = Fighter::factory()->create();
    $archived->delete();

    expect(listedIds())->toBe([$active->id])
        ->and(listedIds('?archived=without'))->toBe([$active->id])
        ->and(listedIds('?archived=only'))->toBe([$archived->id]);

    $this->actingAs($this->admin)->getJson('/api/fighters?archived=only')
        ->assertJsonPath('data.0.archived_at', fn (?string $date) => $date !== null);
});

it('sorts by name, age, weight, record and newest', function () {
    $a = Fighter::factory()->aged(30)->create(['last_name' => 'Alaoui', 'first_name' => 'Omar', 'weight_kg' => '80.00', 'wins' => 2, 'losses' => 0, 'created_at' => now()->subDays(3)]);
    $b = Fighter::factory()->aged(15)->create(['last_name' => 'Bennani', 'first_name' => 'Sara', 'weight_kg' => '50.00', 'wins' => 9, 'losses' => 4, 'created_at' => now()->subDays(1)]);
    $c = Fighter::factory()->aged(22)->create(['last_name' => 'Chraibi', 'first_name' => 'Adam', 'weight_kg' => '65.00', 'wins' => 9, 'losses' => 1, 'created_at' => now()->subDays(2)]);

    expect(listedIds())->toBe([$a->id, $b->id, $c->id])
        ->and(listedIds('?sort=name&direction=desc'))->toBe([$c->id, $b->id, $a->id])
        ->and(listedIds('?sort=age'))->toBe([$b->id, $c->id, $a->id])
        ->and(listedIds('?sort=age&direction=desc'))->toBe([$a->id, $c->id, $b->id])
        ->and(listedIds('?sort=weight'))->toBe([$b->id, $c->id, $a->id])
        ->and(listedIds('?sort=record'))->toBe([$c->id, $b->id, $a->id])
        ->and(listedIds('?sort=newest'))->toBe([$b->id, $c->id, $a->id]);
});

it('validates the filters in French', function () {
    $this->actingAs($this->admin)
        ->getJson('/api/fighters?sex=x&sort=height&age_min=30&age_max=20&archived=all')
        ->assertUnprocessable()
        ->assertJsonValidationErrors([
            'sex' => 'Le champ sexe sélectionné est invalide.',
            'sort' => 'Le champ tri est invalide.',
            'age_max' => 'L’âge maximum doit être supérieur ou égal à l’âge minimum.',
            'archived',
        ]);
});

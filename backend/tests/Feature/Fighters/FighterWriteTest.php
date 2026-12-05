<?php

use App\Enums\TournamentStatus;
use App\Models\Club;
use App\Models\Fighter;
use App\Models\Registration;
use App\Models\Tournament;
use App\Models\User;

beforeEach(function () {
    $this->coach = User::factory()->coach()->create();
});

describe('creation and update', function () {
    it('creates a fighter in the coach’s club and returns it', function () {
        $this->actingAs($this->coach)
            ->postJson('/api/fighters', validFighterPayload(['weight_kg' => '62,75', 'license_number' => ' LIC-9 ']))
            ->assertCreated()
            ->assertJsonPath('data.full_name', 'Yassine El Amrani')
            ->assertJsonPath('data.age', 20)
            ->assertJsonPath('data.weight_kg', 62.75)
            ->assertJsonPath('data.license_number', 'LIC-9')
            ->assertJsonPath('data.record.text', '4-1-0')
            ->assertJsonPath('data.club.id', $this->coach->club_id);

        $this->assertDatabaseHas('fighters', ['last_name' => 'El Amrani', 'weight_kg' => '62.75', 'club_id' => $this->coach->club_id]);
    });

    it('counts an empty record as zero', function () {
        $this->actingAs($this->coach)
            ->postJson('/api/fighters', validFighterPayload(['wins' => null, 'losses' => '', 'draws' => null]))
            ->assertCreated()
            ->assertJsonPath('data.record.text', '0-0-0');
    });

    it('updates a fighter', function () {
        $fighter = Fighter::factory()->for($this->coach->club)->create();

        $this->actingAs($this->coach)
            ->putJson("/api/fighters/{$fighter->id}", validFighterPayload(['first_name' => 'Aït-Ali', 'level' => 'advanced']))
            ->assertOk()
            ->assertJsonPath('data.first_name', 'Aït-Ali')
            ->assertJsonPath('data.level_label', 'Avancé');
    });

    it('refuses to edit an archived fighter with a 409', function () {
        $fighter = Fighter::factory()->for($this->coach->club)->create();
        $fighter->delete();

        $this->actingAs($this->coach)
            ->putJson("/api/fighters/{$fighter->id}", validFighterPayload())
            ->assertConflict()
            ->assertJsonPath('message', 'Ce combattant est archivé : restaurez sa fiche avant de la modifier.');
    });
});

describe('duplicates', function () {
    it('refuses the same identity in the same club, naming the club', function () {
        $club = $this->coach->club;
        $payload = validFighterPayload();
        Fighter::factory()->for($club)->create([
            'first_name' => 'YASSINE',
            'last_name' => 'el amrani',
            'birth_date' => $payload['birth_date'],
        ]);

        $this->actingAs($this->coach)
            ->postJson('/api/fighters', $payload)
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['first_name' => "Ce combattant existe déjà au club {$club->name} ({$club->city})."]);
    });

    it('refuses the same identity in another club, naming that club', function () {
        $otherClub = Club::factory()->create(['name' => 'Casa Kick Team', 'city' => 'Casablanca']);
        $payload = validFighterPayload();
        Fighter::factory()->for($otherClub)->create(['first_name' => 'Yassine', 'last_name' => 'El Amrani', 'birth_date' => $payload['birth_date']]);

        $this->actingAs($this->coach)
            ->postJson('/api/fighters', $payload)
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['first_name' => 'Ce combattant existe déjà au club Casa Kick Team (Casablanca).']);
    });

    it('refuses the identity of an archived fighter', function () {
        $club = $this->coach->club;
        $payload = validFighterPayload();
        Fighter::factory()->for($club)->create(['first_name' => 'Yassine', 'last_name' => 'El Amrani', 'birth_date' => $payload['birth_date']])->delete();

        $this->actingAs($this->coach)
            ->postJson('/api/fighters', $payload)
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['first_name' => "Ce combattant existe déjà au club {$club->name} ({$club->city}), dans les fiches archivées."]);
    });

    it('accepts a namesake born on another day, and the fighter itself on update', function () {
        $payload = validFighterPayload();
        $fighter = Fighter::factory()->for($this->coach->club)->create(['first_name' => 'Yassine', 'last_name' => 'El Amrani', 'birth_date' => $payload['birth_date']]);

        $this->actingAs($this->coach)
            ->postJson('/api/fighters', validFighterPayload(['birth_date' => now()->subYears(25)->toDateString()]))
            ->assertCreated();

        $this->actingAs($this->coach)->putJson("/api/fighters/{$fighter->id}", $payload)->assertOk();
    });

    it('keeps license numbers unique, archived fighters included', function () {
        Fighter::factory()->create(['license_number' => 'LIC-42'])->delete();

        $this->actingAs($this->coach)
            ->postJson('/api/fighters', validFighterPayload(['license_number' => 'LIC-42']))
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['license_number' => 'Ce numéro de licence est déjà attribué à un autre combattant.']);
    });
});

describe('validation', function () {
    it('accepts the limits', function (array $overrides) {
        $this->actingAs($this->coach)->postJson('/api/fighters', validFighterPayload($overrides))->assertCreated();
    })->with([
        'age 6' => [['birth_date' => now()->subYears(6)->toDateString()]],
        'age 60' => [['birth_date' => now()->subYears(61)->addDay()->toDateString()]],
        '20 kg' => [['weight_kg' => 20]],
        '150 kg' => [['weight_kg' => '150.00']],
        '100 cm' => [['height_cm' => 100]],
        '230 cm' => [['height_cm' => 230]],
        'no height' => [['height_cm' => null]],
        'apostrophe and accents' => [['first_name' => 'Rachïd', 'last_name' => 'N’Diaye-Ouazzani']],
    ]);

    it('refuses values outside the limits with French messages', function (array $overrides, string $field, string $message) {
        $this->actingAs($this->coach)
            ->postJson('/api/fighters', validFighterPayload($overrides))
            ->assertUnprocessable()
            ->assertJsonValidationErrors([$field => $message]);
    })->with([
        'age 5' => [['birth_date' => now()->subYears(6)->addDay()->toDateString()], 'birth_date', 'L’âge doit être compris entre 6 et 60 ans.'],
        'age 61' => [['birth_date' => now()->subYears(61)->toDateString()], 'birth_date', 'L’âge doit être compris entre 6 et 60 ans.'],
        'bad date' => [['birth_date' => '31/12/2005'], 'birth_date', 'La date de naissance doit être une date valide (AAAA-MM-JJ).'],
        '19.99 kg' => [['weight_kg' => '19.99'], 'weight_kg', 'Le poids doit être compris entre 20 et 150 kg.'],
        '150.01 kg' => [['weight_kg' => '150.01'], 'weight_kg', 'Le poids doit être compris entre 20 et 150 kg.'],
        '3 decimals' => [['weight_kg' => '60.125'], 'weight_kg', 'Le poids accepte deux décimales au maximum (exemple : 62,5).'],
        '99 cm' => [['height_cm' => 99], 'height_cm', 'La taille doit être comprise entre 100 et 230 cm.'],
        '231 cm' => [['height_cm' => 231], 'height_cm', 'La taille doit être comprise entre 100 et 230 cm.'],
        'digits in name' => [['first_name' => 'Yass1ne'], 'first_name', 'Le prénom ne peut contenir que des lettres, des espaces, des tirets et des apostrophes.'],
        'symbols in name' => [['last_name' => 'El_Amrani!'], 'last_name', 'Le nom ne peut contenir que des lettres, des espaces, des tirets et des apostrophes.'],
        'trailing hyphen' => [['last_name' => 'Amrani-'], 'last_name', 'Le nom ne peut contenir que des lettres, des espaces, des tirets et des apostrophes.'],
        'no sex' => [['sex' => null], 'sex', 'Le champ sexe est obligatoire.'],
        'bad level' => [['level' => 'pro'], 'level', 'Le champ niveau sélectionné est invalide.'],
    ]);
});

describe('archive and restore', function () {
    it('archives a fighter, then restores it', function () {
        $fighter = Fighter::factory()->for($this->coach->club)->create();

        $this->actingAs($this->coach)
            ->deleteJson("/api/fighters/{$fighter->id}")
            ->assertOk()
            ->assertJsonPath('data.archived_at', fn (?string $date) => $date !== null);
        expect($fighter->fresh()->trashed())->toBeTrue();

        $this->actingAs($this->coach)->deleteJson("/api/fighters/{$fighter->id}")
            ->assertConflict()
            ->assertJsonPath('message', 'Ce combattant est déjà archivé.');

        $this->actingAs($this->coach)
            ->postJson("/api/fighters/{$fighter->id}/restore")
            ->assertOk()
            ->assertJsonPath('data.archived_at', null);
        expect($fighter->fresh()->trashed())->toBeFalse();

        $this->actingAs($this->coach)->postJson("/api/fighters/{$fighter->id}/restore")
            ->assertConflict()
            ->assertJsonPath('message', 'Ce combattant n’est pas archivé.');
    });

    it('refuses to archive a fighter registered in a tournament that is not completed', function (TournamentStatus $status) {
        $fighter = Fighter::factory()->for($this->coach->club)->create();
        $tournament = Tournament::factory()->inStatus($status)->create(['name' => 'Open de Marrakech']);
        Registration::factory()->for($tournament)->for($fighter)->create();

        $this->actingAs($this->coach)
            ->deleteJson("/api/fighters/{$fighter->id}")
            ->assertConflict()
            ->assertJsonPath('message', 'Impossible d’archiver ce combattant : il est inscrit au tournoi « Open de Marrakech », qui n’est pas terminé.');

        expect($fighter->fresh()->trashed())->toBeFalse();
    })->with([TournamentStatus::Draft, TournamentStatus::RegistrationOpen, TournamentStatus::InProgress]);

    it('archives a fighter whose tournaments are all completed', function () {
        $fighter = Fighter::factory()->for($this->coach->club)->create();
        Registration::factory()->for(Tournament::factory()->completed())->for($fighter)->create();

        $this->actingAs($this->coach)->deleteJson("/api/fighters/{$fighter->id}")->assertOk();
    });
});

describe('registrations', function () {
    it('lists the fighter’s tournaments, most recent first', function () {
        $fighter = Fighter::factory()->for($this->coach->club)->create();
        $old = Tournament::factory()->completed()->startingOn(now()->subMonths(6))->create(['name' => 'Coupe du Souss']);
        $next = Tournament::factory()->registrationOpen()->startingOn(now()->addMonth())->create(['name' => 'Open de Marrakech']);
        Registration::factory()->for($old)->for($fighter)->weighedIn('61.20')->create(['declared_weight_kg' => '61.50']);
        Registration::factory()->for($next)->for($fighter)->create(['declared_weight_kg' => '62.00']);

        $this->actingAs($this->coach)
            ->getJson("/api/fighters/{$fighter->id}/registrations")
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('data.0.tournament.name', 'Open de Marrakech')
            ->assertJsonPath('data.0.tournament.status', 'registration_open')
            ->assertJsonPath('data.0.tournament.status_label', 'Inscriptions ouvertes')
            ->assertJsonPath('data.0.declared_weight_kg', 62)
            ->assertJsonPath('data.0.weighed_weight_kg', null)
            ->assertJsonPath('data.0.category', null)
            ->assertJsonPath('data.1.tournament.name', 'Coupe du Souss')
            ->assertJsonPath('data.1.weighed_weight_kg', 61.2)
            ->assertJsonPath('data.1.status_label', 'Pesé');
    });

    it('is empty for a fighter without tournaments, archived ones included', function () {
        $fighter = Fighter::factory()->for($this->coach->club)->create();
        $fighter->delete();

        $this->actingAs($this->coach)
            ->getJson("/api/fighters/{$fighter->id}/registrations")
            ->assertOk()
            ->assertExactJson(['data' => []]);
    });
});

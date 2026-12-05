<?php

use App\Models\Club;
use App\Models\Fighter;
use App\Models\InviteCode;
use App\Models\Registration;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

beforeEach(function () {
    $this->admin = User::factory()->superAdmin()->create();
});

describe('list and details', function () {
    it('paginates clubs by name with their counts and the list of cities', function () {
        $atlas = Club::factory()->create(['name' => 'Atlas Fight Club', 'city' => 'Marrakech']);
        Club::factory()->create(['name' => 'Zitoun Gym', 'city' => 'Meknès']);
        User::factory()->coach($atlas)->count(2)->create();
        User::factory()->coach($atlas)->create(['deactivated_at' => now()]);
        Fighter::factory()->for($atlas)->count(3)->create();
        Fighter::factory()->for($atlas)->create()->delete();
        InviteCode::factory()->for($atlas)->count(2)->create(['created_by' => $this->admin->id]);
        InviteCode::factory()->for($atlas)->revoked()->create(['created_by' => $this->admin->id]);

        $this->actingAs($this->admin)
            ->getJson('/api/admin/clubs')
            ->assertOk()
            ->assertJsonPath('meta.total', 2)
            ->assertJsonPath('cities', ['Marrakech', 'Meknès'])
            ->assertJsonPath('data.0.name', 'Atlas Fight Club')
            ->assertJsonPath('data.0.logo_url', null)
            ->assertJsonPath('data.0.counts', [
                'coaches' => 3,
                'active_coaches' => 2,
                'fighters' => 3,
                'archived_fighters' => 1,
                'usable_invite_codes' => 2,
            ])
            ->assertJsonPath('data.1.name', 'Zitoun Gym');
    });

    it('searches by name or city and filters by city', function () {
        Club::factory()->create(['name' => 'Atlas Fight Club', 'city' => 'Marrakech']);
        Club::factory()->create(['name' => 'Casa Kick Team', 'city' => 'Casablanca']);
        Club::factory()->create(['name' => 'Ring Atlas', 'city' => 'Casablanca']);

        $names = fn (string $query) => $this->actingAs($this->admin)->getJson("/api/admin/clubs{$query}")->json('data.*.name');

        expect($names('?search=atlas'))->toBe(['Atlas Fight Club', 'Ring Atlas'])
            ->and($names('?search=marra'))->toBe(['Atlas Fight Club'])
            ->and($names('?city=Casablanca'))->toBe(['Casa Kick Team', 'Ring Atlas'])
            ->and($names('?city=Casablanca&search=atlas'))->toBe(['Ring Atlas']);
    });

    it('shows a club with its coaches and counts', function () {
        $club = Club::factory()->create();
        $coach = User::factory()->coach($club)->create(['name' => 'Hamza Ouali', 'deactivated_at' => now()]);

        $this->actingAs($this->admin)
            ->getJson("/api/admin/clubs/{$club->id}")
            ->assertOk()
            ->assertJsonPath('data.id', $club->id)
            ->assertJsonPath('data.coaches.0.id', $coach->id)
            ->assertJsonPath('data.coaches.0.deactivated_at', fn (?string $date) => $date !== null)
            ->assertJsonPath('data.counts.coaches', 1)
            ->assertJsonPath('data.counts.active_coaches', 0);
    });
});

describe('create, update, delete', function () {
    it('creates a club with a slug', function () {
        $this->actingAs($this->admin)
            ->postJson('/api/admin/clubs', ['name' => '  Riad   Boxing ', 'city' => 'Safi', 'phone' => '+212 6 12 34 56 78'])
            ->assertCreated()
            ->assertJsonPath('data.name', 'Riad Boxing')
            ->assertJsonPath('data.slug', 'riad-boxing')
            ->assertJsonPath('data.phone', '0612345678')
            ->assertJsonPath('data.counts.fighters', 0);
    });

    it('validates a club in French', function () {
        Club::factory()->create(['name' => 'Riad Boxing', 'city' => 'Safi']);

        $this->actingAs($this->admin)
            ->postJson('/api/admin/clubs', ['name' => 'Riad Boxing', 'city' => 'Safi', 'phone' => '123'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors([
                'name' => 'Un club porte déjà ce nom dans cette ville.',
                'phone' => 'Le numéro de téléphone doit être un numéro marocain valide (exemple : 06 12 34 56 78).',
            ]);

        $this->actingAs($this->admin)
            ->postJson('/api/admin/clubs', ['name' => 'Riad Boxing', 'city' => 'Agadir'])
            ->assertCreated();
    });

    it('updates a club and its slug', function () {
        $club = Club::factory()->create(['name' => 'Riad Boxing', 'city' => 'Safi']);

        $this->actingAs($this->admin)
            ->putJson("/api/admin/clubs/{$club->id}", ['name' => 'Riad Boxing Club', 'city' => 'Safi', 'phone' => null])
            ->assertOk()
            ->assertJsonPath('data.slug', 'riad-boxing-club');

        $this->actingAs($this->admin)
            ->putJson("/api/admin/clubs/{$club->id}", ['name' => 'Riad Boxing Club', 'city' => 'Safi'])
            ->assertOk();
    });

    it('deletes an empty club with its codes and logo', function () {
        Storage::fake('public');
        $club = Club::factory()->create();
        InviteCode::factory()->for($club)->create(['created_by' => $this->admin->id]);
        $this->actingAs($this->admin)->post("/api/admin/clubs/{$club->id}/logo", ['logo' => UploadedFile::fake()->image('logo.png', 500, 300)], ['Accept' => 'application/json']);
        $logo = $club->fresh()->logo_path;

        $this->actingAs($this->admin)->deleteJson("/api/admin/clubs/{$club->id}")->assertNoContent();

        $this->assertModelMissing($club);
        expect(InviteCode::query()->where('club_id', $club->id)->exists())->toBeFalse();
        Storage::disk('public')->assertMissing($logo);
    });

    it('refuses to delete a club that still has coaches or fighters', function (Closure $member) {
        $club = Club::factory()->create();
        $member($club);

        $this->actingAs($this->admin)
            ->deleteJson("/api/admin/clubs/{$club->id}")
            ->assertConflict()
            ->assertJsonPath('message', 'Impossible de supprimer ce club : il a encore des coachs ou des combattants (archivés compris).');

        $this->assertModelExists($club);
    })->with([
        'a coach' => [fn (Club $club) => User::factory()->coach($club)->create()],
        'a fighter' => [fn (Club $club) => Fighter::factory()->for($club)->create()],
        'an archived fighter' => [fn (Club $club) => Fighter::factory()->for($club)->create()->delete()],
        'a registration' => [function (Club $club) {
            $fighter = Fighter::factory()->for($club)->create();
            Registration::factory()->for($fighter)->create(['registered_by' => test()->admin->id]);
            $fighter->update(['club_id' => Club::factory()->create()->id]);
        }],
    ]);
});

describe('logo', function () {
    it('fits the logo in a 400x400 WebP and deletes the previous one', function () {
        Storage::fake('public');
        $club = Club::factory()->create();

        $this->actingAs($this->admin)
            ->post("/api/admin/clubs/{$club->id}/logo", ['logo' => UploadedFile::fake()->image('logo.png', 800, 400)], ['Accept' => 'application/json'])
            ->assertOk()
            ->assertJsonPath('data.logo_url', fn (string $url) => str_starts_with($url, 'http') && str_ends_with($url, '.webp'));

        $first = $club->fresh()->logo_path;
        expect(getimagesizefromstring(Storage::disk('public')->get($first)))->toMatchArray([0 => 400, 1 => 400, 'mime' => 'image/webp']);

        $this->actingAs($this->admin)
            ->post("/api/admin/clubs/{$club->id}/logo", ['logo' => UploadedFile::fake()->image('logo.jpg', 400, 400)], ['Accept' => 'application/json'])
            ->assertOk();

        Storage::disk('public')->assertMissing($first);
        Storage::disk('public')->assertExists($club->fresh()->logo_path);
    });

    it('validates the logo in French', function () {
        $club = Club::factory()->create();

        $this->actingAs($this->admin)
            ->post("/api/admin/clubs/{$club->id}/logo", ['logo' => UploadedFile::fake()->create('logo.svg', 10, 'image/svg+xml')], ['Accept' => 'application/json'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['logo' => 'Le logo doit être une image JPG, PNG ou WebP.']);
    });
});

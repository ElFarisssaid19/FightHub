<?php

namespace Database\Seeders;

use App\Enums\Discipline;
use App\Enums\Sex;
use App\Enums\TournamentStatus;
use App\Enums\UserRole;
use App\Models\Club;
use App\Models\Fighter;
use App\Models\InviteCode;
use App\Models\Registration;
use App\Models\Tournament;
use App\Models\User;
use Database\Factories\Support\MoroccanNames;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;

/**
 * Fictional demo data for local development (never run in production).
 *
 * Demo logins (password "password"): coach@fighthub.test (Atlas Fight Club, Marrakech),
 * then coach2@fighthub.test ... coach9@fighthub.test for the other coaches, in club order.
 */
class DemoSeeder extends Seeder
{
    /**
     * Fictional clubs: [name, city, number of coaches].
     *
     * @var list<array{0: string, 1: string, 2: int}>
     */
    private const array CLUBS = [
        ['Atlas Fight Club', 'Marrakech', 2],
        ['Club Nour Chichaoua', 'Chichaoua', 1],
        ['Casa Kick Team', 'Casablanca', 2],
        ['Souss Combat Agadir', 'Agadir', 1],
        ['Rabat Warriors', 'Rabat', 2],
        ['Fès Fighting Academy', 'Fès', 1],
    ];

    /**
     * Known demo coach login (first coach of the first club).
     */
    public const string DEMO_COACH_EMAIL = 'coach@fighthub.test';

    /**
     * Number of fighters spread over the clubs.
     */
    private const int FIGHTERS = 80;

    /**
     * Number of registrations to the open tournament.
     */
    private const int REGISTRATIONS = 40;

    /**
     * Seed the demo data.
     */
    public function run(): void
    {
        if (Club::query()->exists()) {
            $this->command?->warn('Données de démo ignorées : des clubs existent déjà (utilisez migrate:fresh --seed).');

            return;
        }

        $admin = $this->superAdmin();
        $clubs = $this->seedClubsAndCoaches($admin);
        $this->seedSpareInviteCodes($clubs, $admin);
        $fighters = $this->seedFighters($clubs);
        $this->seedOpenTournament($admin, $fighters);
        $this->seedDraftTournament($admin);

        $this->printLogins();
    }

    /**
     * The super admin created by SuperAdminSeeder (created first if missing).
     */
    private function superAdmin(): User
    {
        if (! User::query()->where('role', UserRole::SuperAdmin)->exists()) {
            $this->call(SuperAdminSeeder::class);
        }

        return User::query()->where('role', UserRole::SuperAdmin)->oldest('id')->firstOrFail();
    }

    /**
     * Create the clubs, their coaches and the (used) invite codes the coaches signed up with.
     *
     * @return Collection<int, Club>
     */
    private function seedClubsAndCoaches(User $admin): Collection
    {
        $coachNumber = 1;

        return collect(self::CLUBS)->map(function (array $definition, int $index) use ($admin, &$coachNumber): Club {
            [$name, $city, $coachCount] = $definition;

            $club = Club::factory()->create([
                'name' => $name,
                'slug' => Club::uniqueSlug($name),
                'city' => $city,
            ]);

            for ($i = 0; $i < $coachCount; $i++) {
                $isDemoCoach = $coachNumber === 1;

                $coach = User::factory()->coach($club)->create([
                    'name' => $isDemoCoach ? 'Youssef El Amrani' : MoroccanNames::fullName(Sex::Male),
                    'email' => $isDemoCoach ? self::DEMO_COACH_EMAIL : "coach{$coachNumber}@fighthub.test",
                    'created_at' => now()->subDays(30 - $index),
                ]);

                InviteCode::factory()->for($club)->used($coach)->create([
                    'created_by' => $admin->getKey(),
                    'used_at' => $coach->created_at,
                    'created_at' => $coach->created_at->copy()->subDay(),
                ]);

                $coachNumber++;
            }

            return $club;
        });
    }

    /**
     * Invite codes in every other state: usable, usable without expiry, expired and revoked.
     *
     * @param  Collection<int, Club>  $clubs
     */
    private function seedSpareInviteCodes(Collection $clubs, User $admin): void
    {
        $codes = InviteCode::factory()->state(['created_by' => $admin->getKey()]);

        foreach ($clubs as $club) {
            $codes->for($club)->create();
        }

        $codes->for($clubs[1])->withoutExpiry()->create();
        $codes->for($clubs[2])->expired()->create();
        $codes->for($clubs[3])->revoked()->create();
    }

    /**
     * About 80 fighters (ages 10 to 40) spread evenly over the clubs.
     *
     * @param  Collection<int, Club>  $clubs
     * @return Collection<int, Fighter>
     */
    private function seedFighters(Collection $clubs): Collection
    {
        $perClub = intdiv(self::FIGHTERS, $clubs->count());
        $extra = self::FIGHTERS % $clubs->count();

        return $clubs->flatMap(fn (Club $club, int $index) => Fighter::factory()
            ->count($perClub + ($index < $extra ? 1 : 0))
            ->for($club)
            ->create());
    }

    /**
     * The tournament open for registration, with preset categories and ~40 registrations
     * (some weighed in, one withdrawn).
     *
     * @param  Collection<int, Fighter>  $fighters
     */
    private function seedOpenTournament(User $admin, Collection $fighters): void
    {
        $startsOn = Carbon::today()->addWeeks(4)->next(Carbon::SATURDAY);
        $name = "Open de Marrakech de Kickboxing {$startsOn->year}";

        $tournament = Tournament::factory()->withPresetCategories()->create([
            'name' => $name,
            'slug' => Tournament::uniqueSlug($name),
            'discipline' => Discipline::Kickboxing,
            'city' => 'Marrakech',
            'venue' => 'Salle omnisports de Marrakech',
            'starts_on' => $startsOn->toDateString(),
            'ends_on' => $startsOn->copy()->addDay()->toDateString(),
            'registration_deadline' => $startsOn->copy()->subDays(5)->setTime(23, 59),
            'weigh_in_tolerance_kg' => '0.50',
            'status' => TournamentStatus::RegistrationOpen,
            'description' => 'Tournoi de démonstration : catégories générées depuis les préréglages par défaut.',
            'created_by' => $admin->getKey(),
        ]);

        $fighters->shuffle()->take(self::REGISTRATIONS)->values()->each(function (Fighter $fighter, int $index) use ($tournament) {
            $registration = Registration::factory()->inMatchingCategory();

            $registration = match (true) {
                $index < 12 => $registration->weighedIn(),
                $index === 12 => $registration->withdrawn(),
                default => $registration,
            };

            $registration->create([
                'tournament_id' => $tournament->getKey(),
                'fighter_id' => $fighter->getKey(),
            ]);
        });
    }

    /**
     * A draft tournament, not visible to coaches yet.
     */
    private function seedDraftTournament(User $admin): void
    {
        $startsOn = Carbon::today()->addMonths(3)->next(Carbon::SATURDAY);
        $name = "Coupe du Souss de K-1 {$startsOn->year}";

        Tournament::factory()->draft()->create([
            'name' => $name,
            'slug' => Tournament::uniqueSlug($name),
            'discipline' => Discipline::K1,
            'city' => 'Agadir',
            'venue' => 'Complexe sportif d\'Agadir',
            'starts_on' => $startsOn->toDateString(),
            'ends_on' => null,
            'registration_deadline' => $startsOn->copy()->subWeek()->setTime(23, 59),
            'weigh_in_tolerance_kg' => '0.00',
            'created_by' => $admin->getKey(),
        ]);
    }

    /**
     * Print the demo logins in the console.
     */
    private function printLogins(): void
    {
        $this->command?->table(
            ['Rôle', 'Club', 'Email', 'Mot de passe'],
            User::query()->with('club')->orderBy('id')->get()->map(fn (User $user) => [
                $user->role->label(),
                $user->club?->name ?? '-',
                $user->email,
                $user->isSuperAdmin() ? '(SUPER_ADMIN_PASSWORD)' : 'password',
            ]),
        );
    }
}

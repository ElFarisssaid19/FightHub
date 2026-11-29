<?php

use App\Enums\RegistrationStatus;
use App\Enums\TournamentStatus;
use App\Enums\UserRole;
use App\Models\Bout;
use App\Models\Club;
use App\Models\Fighter;
use App\Models\InviteCode;
use App\Models\Registration;
use App\Models\Tournament;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Database\Seeders\DemoSeeder;
use Database\Seeders\SuperAdminSeeder;
use Illuminate\Support\Facades\Hash;

beforeEach(function () {
    config(['fighthub.super_admin' => [
        'name' => 'Organisateur FightHub',
        'email' => 'organisateur@fighthub.test',
        'password' => 'mot-de-passe-solide',
    ]]);
});

it('creates the super admin from the environment', function () {
    $this->seed(DatabaseSeeder::class);

    $admin = User::sole();

    expect($admin->email)->toBe('organisateur@fighthub.test')
        ->and($admin->name)->toBe('Organisateur FightHub')
        ->and($admin->role)->toBe(UserRole::SuperAdmin)
        ->and($admin->club_id)->toBeNull()
        ->and(Hash::check('mot-de-passe-solide', $admin->password))->toBeTrue();
});

it('creates the super admin only once and never resets its password', function () {
    $this->seed(SuperAdminSeeder::class);
    config(['fighthub.super_admin.password' => 'autre-mot-de-passe']);

    $this->seed(SuperAdminSeeder::class);

    expect(User::count())->toBe(1)
        ->and(Hash::check('mot-de-passe-solide', User::sole()->password))->toBeTrue();
});

it('restores the super admin role of an existing account', function () {
    User::factory()->coach()->create(['email' => 'organisateur@fighthub.test']);

    $this->seed(SuperAdminSeeder::class);

    expect(User::where('email', 'organisateur@fighthub.test')->sole())
        ->role->toBe(UserRole::SuperAdmin)
        ->club_id->toBeNull();
});

it('refuses to run without super admin credentials', function () {
    config(['fighthub.super_admin.password' => null]);

    app(SuperAdminSeeder::class)->run();
})->throws(RuntimeException::class, 'SUPER_ADMIN_EMAIL et SUPER_ADMIN_PASSWORD doivent être définis');

it('refuses a placeholder password in production', function () {
    app()->detectEnvironment(fn () => 'production');
    config(['fighthub.super_admin.password' => 'password']);

    app(SuperAdminSeeder::class)->run();
})->throws(RuntimeException::class, 'Choisissez un vrai mot de passe');

it('skips the demo data outside the local environment', function () {
    app()->detectEnvironment(fn () => 'production');

    app(DatabaseSeeder::class)();

    expect(User::count())->toBe(1)
        ->and(Club::count())->toBe(0);
});

it('adds the demo data in the local environment', function () {
    app()->detectEnvironment(fn () => 'local');

    app(DatabaseSeeder::class)();

    expect(Club::count())->toBe(6)
        ->and(User::where('role', UserRole::SuperAdmin)->count())->toBe(1);
});

it('seeds consistent demo data', function () {
    $this->seed([SuperAdminSeeder::class, DemoSeeder::class]);

    $demoCoach = User::where('email', 'coach@fighthub.test')->sole();
    $open = Tournament::openForRegistration()->sole();
    $registrations = $open->registrations;

    expect(Club::pluck('city')->all())->toEqualCanonicalizing(['Marrakech', 'Chichaoua', 'Casablanca', 'Agadir', 'Rabat', 'Fès'])
        ->and(Club::withCount('coaches')->get()->pluck('coaches_count')->every(fn ($count) => $count >= 1 && $count <= 2))->toBeTrue()
        ->and($demoCoach->isCoach())->toBeTrue()
        ->and($demoCoach->club->city)->toBe('Marrakech')
        ->and(Hash::check('password', $demoCoach->password))->toBeTrue()
        ->and(User::where('email', 'coach2@fighthub.test')->exists())->toBeTrue()
        ->and(Fighter::count())->toBe(80)
        ->and(Fighter::all()->every(fn (Fighter $fighter) => $fighter->age >= 10 && $fighter->age <= 40))->toBeTrue()
        ->and($open->categories()->count())->toBeGreaterThan(50)
        ->and($registrations)->toHaveCount(40)
        ->and($registrations->whereNull('category_id'))->toBeEmpty()
        ->and($registrations->where('status', RegistrationStatus::WeighedIn)->count())->toBeGreaterThan(0)
        ->and($registrations->where('status', RegistrationStatus::Withdrawn))->toHaveCount(1)
        ->and(Tournament::withStatus(TournamentStatus::Draft)->count())->toBe(1)
        ->and(Bout::count())->toBe(0);
});

it('seeds registrations consistent with each fighter club and category', function () {
    $this->seed([SuperAdminSeeder::class, DemoSeeder::class]);

    $registrations = Registration::with(['fighter', 'category', 'tournament', 'registeredBy'])->get();

    foreach ($registrations as $registration) {
        $fighter = $registration->fighter;

        expect($registration->club_id)->toBe($fighter->club_id)
            ->and($registration->registeredBy->club_id)->toBe($fighter->club_id)
            ->and($registration->category->matches($fighter->sex, $fighter->ageOn($registration->tournament->starts_on), $registration->effective_weight_kg))
            ->toBeTrue();
    }
});

it('seeds invite codes in every state', function () {
    $this->seed([SuperAdminSeeder::class, DemoSeeder::class]);

    $codes = InviteCode::all();
    $coachCount = User::where('role', UserRole::Coach)->count();

    expect($codes->whereNotNull('used_at'))->toHaveCount($coachCount)
        ->and($codes->filter->isUsable()->count())->toBeGreaterThanOrEqual(6)
        ->and($codes->filter(fn ($code) => $code->isUsable() && $code->expires_at === null))->not->toBeEmpty()
        ->and($codes->filter(fn ($code) => $code->used_at === null && $code->expires_at?->isPast()))->not->toBeEmpty()
        ->and($codes->whereNotNull('revoked_at'))->not->toBeEmpty()
        ->and($codes->pluck('code'))->each->toMatch(InviteCode::PATTERN);
});

it('does not seed the demo data twice', function () {
    $this->seed([SuperAdminSeeder::class, DemoSeeder::class]);

    $this->seed(DemoSeeder::class);

    expect(Club::count())->toBe(6)
        ->and(Fighter::count())->toBe(80);
});

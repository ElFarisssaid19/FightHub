<?php

namespace Database\Factories;

use App\Enums\Discipline;
use App\Enums\TournamentStatus;
use App\Models\Tournament;
use App\Models\User;
use App\Support\CategoryPresets;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;

/**
 * @extends Factory<Tournament>
 */
class TournamentFactory extends Factory
{
    /**
     * Define the model's default state: a draft tournament in 3 to 12 weeks.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $city = fake()->randomElement(ClubFactory::CITIES);
        $discipline = fake()->randomElement(Discipline::cases());
        $startsOn = Carbon::today()->addDays(fake()->numberBetween(21, 84));
        $name = "Open de {$city} de {$discipline->label()} {$startsOn->year}";

        return [
            'name' => $name,
            'slug' => Str::slug($name).'-'.Str::lower(Str::random(6)),
            'discipline' => $discipline,
            'city' => $city,
            'venue' => fake()->randomElement(['Salle omnisports', 'Complexe sportif', 'Palais des sports']).' de '.$city,
            'starts_on' => $startsOn->toDateString(),
            'ends_on' => fake()->boolean() ? $startsOn->copy()->addDay()->toDateString() : null,
            'registration_deadline' => $startsOn->copy()->subDays(5)->setTime(23, 59),
            'weigh_in_tolerance_kg' => fake()->randomElement(['0.00', '0.50', '1.00']),
            'status' => TournamentStatus::Draft,
            'description' => null,
            'created_by' => User::factory()->superAdmin(),
        ];
    }

    /**
     * A tournament in the given status.
     */
    public function inStatus(TournamentStatus $status): static
    {
        return $this->state(fn (array $attributes) => ['status' => $status]);
    }

    /**
     * A draft tournament (not visible to coaches).
     */
    public function draft(): static
    {
        return $this->inStatus(TournamentStatus::Draft);
    }

    /**
     * A tournament open for registration.
     */
    public function registrationOpen(): static
    {
        return $this->inStatus(TournamentStatus::RegistrationOpen);
    }

    /**
     * A tournament that took place in the past.
     */
    public function completed(): static
    {
        return $this->state(function (array $attributes) {
            $startsOn = Carbon::today()->subDays(fake()->numberBetween(14, 200));

            return [
                'status' => TournamentStatus::Completed,
                'starts_on' => $startsOn->toDateString(),
                'ends_on' => null,
                'registration_deadline' => $startsOn->copy()->subDays(5)->setTime(23, 59),
            ];
        });
    }

    /**
     * A tournament starting on the given date.
     */
    public function startingOn(Carbon|string $date): static
    {
        return $this->state(function (array $attributes) use ($date) {
            $startsOn = Carbon::parse($date)->startOfDay();

            return [
                'starts_on' => $startsOn->toDateString(),
                'ends_on' => null,
                'registration_deadline' => $startsOn->copy()->subDays(5)->setTime(23, 59),
            ];
        });
    }

    /**
     * Create the tournament's categories from a preset of config/fighthub.php.
     */
    public function withPresetCategories(?string $preset = null): static
    {
        return $this->afterCreating(function (Tournament $tournament) use ($preset) {
            $tournament->categories()->createMany(app(CategoryPresets::class)->rows($preset));
        });
    }
}

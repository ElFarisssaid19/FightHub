<?php

namespace Database\Factories;

use App\Enums\RegistrationStatus;
use App\Models\Club;
use App\Models\Fighter;
use App\Models\Registration;
use App\Models\Tournament;
use App\Models\User;
use App\Support\Weight;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Registration>
 */
class RegistrationFactory extends Factory
{
    /**
     * Define the model's default state: a fighter registered by a coach of their club,
     * with a declared weight close to their last known weight, not yet weighed in.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'tournament_id' => Tournament::factory()->registrationOpen(),
            'fighter_id' => Fighter::factory(),
            'club_id' => fn (array $attributes) => Fighter::withTrashed()->find($attributes['fighter_id'])->club_id,
            'declared_weight_kg' => fn (array $attributes) => self::near(Fighter::withTrashed()->find($attributes['fighter_id'])->weight_kg, 1.0),
            'weighed_weight_kg' => null,
            'weighed_at' => null,
            'status' => RegistrationStatus::Registered,
            'category_id' => null,
            'registered_by' => fn (array $attributes) => User::query()->where('club_id', $attributes['club_id'])->first()
                ?? User::factory()->coach(Club::find($attributes['club_id'])),
        ];
    }

    /**
     * Place the registration in the tournament category matching the fighter (if any).
     */
    public function inMatchingCategory(): static
    {
        return $this->state(fn (array $attributes) => [
            'category_id' => fn (array $attributes) => Tournament::find($attributes['tournament_id'])
                ->findCategoryFor(
                    Fighter::withTrashed()->find($attributes['fighter_id']),
                    $attributes['weighed_weight_kg'] ?? $attributes['declared_weight_kg'],
                )?->getKey(),
        ]);
    }

    /**
     * A fighter weighed in, at the given weight or close to the declared one.
     */
    public function weighedIn(string|int|float|null $weight = null): static
    {
        return $this->state(fn (array $attributes) => [
            'weighed_weight_kg' => $weight === null
                ? fn (array $attributes) => self::near($attributes['declared_weight_kg'], 0.5)
                : number_format((float) $weight, 2, '.', ''),
            'weighed_at' => now()->subHours(fake()->numberBetween(1, 20)),
            'status' => RegistrationStatus::WeighedIn,
        ]);
    }

    /**
     * A fighter who withdrew.
     */
    public function withdrawn(): static
    {
        return $this->state(fn (array $attributes) => ['status' => RegistrationStatus::Withdrawn]);
    }

    /**
     * A disqualified fighter.
     */
    public function disqualified(): static
    {
        return $this->state(fn (array $attributes) => ['status' => RegistrationStatus::Disqualified]);
    }

    /**
     * A weight within +/- $spread kg of the given one, as a decimal string.
     */
    private static function near(string|int|float $kilograms, float $spread): string
    {
        $spreadHundredths = (int) round($spread * 100);
        $hundredths = Weight::toHundredths($kilograms) + fake()->numberBetween(-$spreadHundredths, $spreadHundredths);

        return number_format(max($hundredths, 2000) / 100, 2, '.', '');
    }
}

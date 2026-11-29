<?php

namespace Database\Factories;

use App\Enums\BoutMethod;
use App\Enums\BoutStatus;
use App\Enums\Corner;
use App\Models\Bout;
use App\Models\Category;
use App\Models\Registration;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Bout>
 */
class BoutFactory extends Factory
{
    /**
     * Define the model's default state: an empty pending first-round bout, at the next
     * free position of its category.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'category_id' => Category::factory(),
            'tournament_id' => fn (array $attributes) => Category::find($attributes['category_id'])->tournament_id,
            'round' => 1,
            'position' => fn (array $attributes) => (int) Bout::query()
                ->where('category_id', $attributes['category_id'])
                ->where('round', $attributes['round'])
                ->max('position') + 1,
            'red_registration_id' => null,
            'blue_registration_id' => null,
            'winner_registration_id' => null,
            'method' => null,
            'status' => BoutStatus::Pending,
            'next_bout_id' => null,
            'next_corner' => null,
            'completed_at' => null,
            'notes' => null,
        ];
    }

    /**
     * A bout between two registrations.
     */
    public function between(Registration $red, Registration $blue): static
    {
        return $this->state(fn (array $attributes) => [
            'red_registration_id' => $red->getKey(),
            'blue_registration_id' => $blue->getKey(),
        ]);
    }

    /**
     * A completed bout won by the given registration.
     */
    public function wonBy(Registration $winner, BoutMethod $method = BoutMethod::Decision): static
    {
        return $this->state(fn (array $attributes) => [
            'winner_registration_id' => $winner->getKey(),
            'method' => $method,
            'status' => BoutStatus::Completed,
            'completed_at' => now(),
        ]);
    }

    /**
     * A bye: the registration goes through to the next round without fighting.
     */
    public function bye(Registration $registration): static
    {
        return $this->state(fn (array $attributes) => [
            'red_registration_id' => $registration->getKey(),
            'blue_registration_id' => null,
            'winner_registration_id' => $registration->getKey(),
            'method' => null,
            'status' => BoutStatus::Bye,
            'completed_at' => null,
        ]);
    }

    /**
     * The winner moves on to the given bout, in the given corner.
     */
    public function feeding(Bout $next, Corner $corner): static
    {
        return $this->state(fn (array $attributes) => [
            'next_bout_id' => $next->getKey(),
            'next_corner' => $corner,
        ]);
    }

    /**
     * A bout of the given round.
     */
    public function round(int $round): static
    {
        return $this->state(fn (array $attributes) => ['round' => $round]);
    }
}

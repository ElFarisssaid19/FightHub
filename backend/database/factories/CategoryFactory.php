<?php

namespace Database\Factories;

use App\Enums\Sex;
use App\Models\Category;
use App\Models\Tournament;
use App\Support\Weight;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Category>
 */
class CategoryFactory extends Factory
{
    /**
     * Define the model's default state: male cadets (14-15), over 52 and up to 57 kg.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'tournament_id' => Tournament::factory(),
            'sex' => Sex::Male,
            'age_min' => 14,
            'age_max' => 15,
            'weight_min' => '52.00',
            'weight_max' => '57.00',
            'name' => fn (array $attributes) => self::nameFor($attributes),
            'sort_order' => fake()->numberBetween(1, 100),
        ];
    }

    /**
     * A male category.
     */
    public function male(): static
    {
        return $this->state(fn (array $attributes) => ['sex' => Sex::Male]);
    }

    /**
     * A female category.
     */
    public function female(): static
    {
        return $this->state(fn (array $attributes) => ['sex' => Sex::Female]);
    }

    /**
     * An inclusive age range.
     */
    public function ages(int $min, int $max): static
    {
        return $this->state(fn (array $attributes) => ['age_min' => $min, 'age_max' => $max]);
    }

    /**
     * A weight range: more than $min (exclusive), up to $max (inclusive). Null means no bound.
     */
    public function weights(string|int|float|null $min, string|int|float|null $max): static
    {
        return $this->state(fn (array $attributes) => [
            'weight_min' => $min === null ? null : number_format((float) $min, 2, '.', ''),
            'weight_max' => $max === null ? null : number_format((float) $max, 2, '.', ''),
        ]);
    }

    /**
     * An open class above the given weight (e.g. "+91 kg").
     */
    public function openClass(string|int|float $above): static
    {
        return $this->weights($above, null);
    }

    /**
     * Default name built from the category's rules ("Masculin 14-15 ans -57 kg").
     *
     * @param  array<string, mixed>  $attributes
     */
    private static function nameFor(array $attributes): string
    {
        $sex = $attributes['sex'] instanceof Sex ? $attributes['sex'] : Sex::from($attributes['sex']);

        $weight = match (true) {
            $attributes['weight_max'] !== null => '-'.Weight::format($attributes['weight_max']).' kg',
            $attributes['weight_min'] !== null => '+'.Weight::format($attributes['weight_min']).' kg',
            default => 'toutes catégories',
        };

        return "{$sex->label()} {$attributes['age_min']}-{$attributes['age_max']} ans {$weight}";
    }
}

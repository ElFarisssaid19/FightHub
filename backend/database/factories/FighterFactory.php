<?php

namespace Database\Factories;

use App\Enums\FighterLevel;
use App\Enums\Sex;
use App\Models\Club;
use App\Models\Fighter;
use Database\Factories\Support\MoroccanNames;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Carbon;

/**
 * @extends Factory<Fighter>
 */
class FighterFactory extends Factory
{
    /**
     * Typical weight (kg) of a combat sports athlete by age, per sex.
     *
     * @var array<string, array<int, int>>
     */
    private const array TYPICAL_WEIGHTS = [
        'male' => [10 => 33, 11 => 37, 12 => 41, 13 => 46, 14 => 52, 15 => 57, 16 => 62, 17 => 66, 18 => 70, 21 => 74, 35 => 78],
        'female' => [10 => 33, 11 => 37, 12 => 42, 13 => 46, 14 => 49, 15 => 52, 16 => 54, 17 => 56, 18 => 58, 35 => 61],
    ];

    /**
     * Typical height (cm) by age, per sex.
     *
     * @var array<string, array<int, int>>
     */
    private const array TYPICAL_HEIGHTS = [
        'male' => [10 => 140, 11 => 145, 12 => 151, 13 => 158, 14 => 165, 15 => 170, 16 => 173, 17 => 175, 18 => 177],
        'female' => [10 => 139, 11 => 145, 12 => 151, 13 => 156, 14 => 159, 15 => 161, 16 => 162, 17 => 163, 18 => 164],
    ];

    /**
     * Define the model's default state: a fighter aged 10 to 40.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'club_id' => Club::factory(),
            'sex' => fake()->randomElement(Sex::cases()),
            'first_name' => fn (array $attributes) => MoroccanNames::firstName(Sex::from(self::value($attributes['sex']))),
            'last_name' => MoroccanNames::lastName(),
            'birth_date' => fn () => self::birthDateForAge(fake()->numberBetween(10, 40)),
            'weight_kg' => fn (array $attributes) => self::realisticWeight($attributes['sex'], $attributes['birth_date']),
            'height_cm' => fn (array $attributes) => self::realisticHeight($attributes['sex'], $attributes['birth_date']),
            'level' => fn (array $attributes) => self::levelForAge(self::ageOf($attributes['birth_date'])),
            'license_number' => fake()->optional(0.7)->passthrough(fake()->unique()->numerify('LIC-########')),
            'photo_path' => null,
            'wins' => fn (array $attributes) => self::recordFor($attributes['level'])['wins'],
            'losses' => fn (array $attributes) => self::recordFor($attributes['level'])['losses'],
            'draws' => fn (array $attributes) => self::recordFor($attributes['level'])['draws'],
            'notes' => null,
        ];
    }

    /**
     * A male fighter.
     */
    public function male(): static
    {
        return $this->state(fn (array $attributes) => ['sex' => Sex::Male]);
    }

    /**
     * A female fighter.
     */
    public function female(): static
    {
        return $this->state(fn (array $attributes) => ['sex' => Sex::Female]);
    }

    /**
     * A fighter of the given age today.
     */
    public function aged(int $years): static
    {
        return $this->state(fn (array $attributes) => ['birth_date' => self::birthDateForAge($years)]);
    }

    /**
     * A fighter of the given level (the record follows the level).
     */
    public function level(FighterLevel $level): static
    {
        return $this->state(fn (array $attributes) => ['level' => $level]);
    }

    /**
     * A beginner fighter.
     */
    public function beginner(): static
    {
        return $this->level(FighterLevel::Beginner);
    }

    /**
     * An advanced fighter.
     */
    public function advanced(): static
    {
        return $this->level(FighterLevel::Advanced);
    }

    /**
     * A fighter without a license number.
     */
    public function withoutLicense(): static
    {
        return $this->state(fn (array $attributes) => ['license_number' => null]);
    }

    /**
     * A random birth date giving exactly this age today.
     */
    public static function birthDateForAge(int $years): string
    {
        return Carbon::today()->subYears($years)->subDays(fake()->numberBetween(0, 360))->toDateString();
    }

    /**
     * A realistic weight in kg (decimal string, e.g. "61.40") for the sex and age.
     */
    public static function realisticWeight(Sex|string $sex, Carbon|string $birthDate): string
    {
        $typical = self::typicalFor(self::TYPICAL_WEIGHTS[self::value($sex)], self::ageOf($birthDate));
        $tenths = fake()->numberBetween((int) round($typical * 8.5), (int) round($typical * 12.5));

        return number_format($tenths / 10, 2, '.', '');
    }

    /**
     * A realistic height in cm for the sex and age.
     */
    public static function realisticHeight(Sex|string $sex, Carbon|string $birthDate): int
    {
        $typical = self::typicalFor(self::TYPICAL_HEIGHTS[self::value($sex)], self::ageOf($birthDate));

        return fake()->numberBetween($typical - 7, $typical + 7);
    }

    /**
     * Pick a level consistent with the age.
     */
    private static function levelForAge(int $age): FighterLevel
    {
        [$beginner, $intermediate, $advanced] = [FighterLevel::Beginner, FighterLevel::Intermediate, FighterLevel::Advanced];

        return fake()->randomElement(match (true) {
            $age < 14 => [$beginner, $beginner, $beginner, $intermediate, $intermediate],
            $age < 18 => [$beginner, $beginner, $intermediate, $intermediate, $advanced],
            default => [$beginner, $intermediate, $intermediate, $advanced, $advanced],
        });
    }

    /**
     * A plausible record for the level.
     *
     * @return array{wins: int, losses: int, draws: int}
     */
    private static function recordFor(FighterLevel|string $level): array
    {
        return match (FighterLevel::from(self::value($level))) {
            FighterLevel::Beginner => ['wins' => fake()->numberBetween(0, 4), 'losses' => fake()->numberBetween(0, 4), 'draws' => fake()->numberBetween(0, 1)],
            FighterLevel::Intermediate => ['wins' => fake()->numberBetween(3, 12), 'losses' => fake()->numberBetween(1, 6), 'draws' => fake()->numberBetween(0, 2)],
            FighterLevel::Advanced => ['wins' => fake()->numberBetween(10, 35), 'losses' => fake()->numberBetween(2, 10), 'draws' => fake()->numberBetween(0, 4)],
        };
    }

    /**
     * Value of the highest age bracket that is <= the age.
     *
     * @param  array<int, int>  $table
     */
    private static function typicalFor(array $table, int $age): int
    {
        $typical = reset($table);

        foreach ($table as $fromAge => $value) {
            if ($age >= $fromAge) {
                $typical = $value;
            }
        }

        return $typical;
    }

    /**
     * Age today for a birth date.
     */
    private static function ageOf(Carbon|string $birthDate): int
    {
        return (int) Carbon::parse($birthDate)->diffInYears(Carbon::today());
    }

    /**
     * Raw value of an enum or string.
     */
    private static function value(\BackedEnum|string $value): string
    {
        return $value instanceof \BackedEnum ? $value->value : $value;
    }
}

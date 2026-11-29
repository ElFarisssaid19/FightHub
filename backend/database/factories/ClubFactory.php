<?php

namespace Database\Factories;

use App\Models\Club;
use Database\Factories\Support\MoroccanNames;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Club>
 */
class ClubFactory extends Factory
{
    /**
     * Moroccan cities used for fictional clubs.
     *
     * @var list<string>
     */
    public const array CITIES = [
        'Marrakech', 'Chichaoua', 'Casablanca', 'Agadir', 'Rabat', 'Fès', 'Tanger', 'Meknès', 'Oujda',
        'Kénitra', 'Tétouan', 'Safi', 'El Jadida', 'Essaouira', 'Beni Mellal', 'Laâyoune',
    ];

    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $city = fake()->randomElement(self::CITIES);
        $name = fake()->randomElement(['Club', 'Team', 'Académie', 'Fight Club']).' '
            .fake()->randomElement(['Atlas', 'Lions', 'Étoile', 'Nour', 'Al Amal', 'Phénix', 'Titans', 'Riad']).' '
            .$city;

        return [
            'name' => $name,
            'slug' => Str::slug($name).'-'.Str::lower(Str::random(6)),
            'city' => $city,
            'phone' => MoroccanNames::phone(),
            'logo_path' => null,
        ];
    }

    /**
     * A club in the given city.
     */
    public function inCity(string $city): static
    {
        return $this->state(fn (array $attributes) => ['city' => $city]);
    }
}

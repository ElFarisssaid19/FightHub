<?php

namespace Database\Factories;

use App\Enums\UserRole;
use App\Models\Club;
use App\Models\User;
use Database\Factories\Support\MoroccanNames;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

/**
 * @extends Factory<User>
 */
class UserFactory extends Factory
{
    /**
     * The current password being used by the factory.
     */
    protected static ?string $password;

    /**
     * Define the model's default state: a coach of a new club.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'name' => MoroccanNames::fullName(),
            'email' => fake()->unique()->safeEmail(),
            'email_verified_at' => now(),
            'password' => static::$password ??= Hash::make('password'),
            'remember_token' => Str::random(10),
            'role' => UserRole::Coach,
            'club_id' => Club::factory(),
            'phone' => MoroccanNames::phone(),
        ];
    }

    /**
     * Indicate that the model's email address should be unverified.
     */
    public function unverified(): static
    {
        return $this->state(fn (array $attributes) => [
            'email_verified_at' => null,
        ]);
    }

    /**
     * A coach, of the given club or of a new one.
     */
    public function coach(?Club $club = null): static
    {
        return $this->state(fn (array $attributes) => [
            'role' => UserRole::Coach,
            'club_id' => $club ?? $attributes['club_id'] ?? Club::factory(),
        ]);
    }

    /**
     * The tournament organizer (no club).
     */
    public function superAdmin(): static
    {
        return $this->state(fn (array $attributes) => [
            'role' => UserRole::SuperAdmin,
            'club_id' => null,
        ]);
    }
}

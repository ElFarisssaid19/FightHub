<?php

namespace Database\Factories;

use App\Models\Club;
use App\Models\InviteCode;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<InviteCode>
 */
class InviteCodeFactory extends Factory
{
    /**
     * Define the model's default state: a usable code, valid for 30 days.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'code' => InviteCode::randomCode(),
            'club_id' => Club::factory(),
            'created_by' => User::factory()->superAdmin(),
            'used_by' => null,
            'used_at' => null,
            'expires_at' => now()->addDays(30),
            'revoked_at' => null,
        ];
    }

    /**
     * A usable code that never expires.
     */
    public function withoutExpiry(): static
    {
        return $this->state(fn (array $attributes) => ['expires_at' => null]);
    }

    /**
     * A code already used by a coach of the code's club (or the given user).
     */
    public function used(?User $user = null): static
    {
        return $this->state(fn (array $attributes) => [
            'used_by' => $user ?? fn (array $attributes) => User::factory()->coach(Club::find($attributes['club_id'])),
            'used_at' => now()->subDays(fake()->numberBetween(1, 20)),
        ]);
    }

    /**
     * A code whose expiry date has passed.
     */
    public function expired(): static
    {
        return $this->state(fn (array $attributes) => [
            'expires_at' => now()->subDays(fake()->numberBetween(1, 30)),
        ]);
    }

    /**
     * A code revoked by the super admin.
     */
    public function revoked(): static
    {
        return $this->state(fn (array $attributes) => [
            'revoked_at' => now()->subDays(fake()->numberBetween(1, 10)),
        ]);
    }
}

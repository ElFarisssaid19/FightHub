<?php

namespace Database\Seeders;

use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Database\Seeder;
use RuntimeException;

class SuperAdminSeeder extends Seeder
{
    /**
     * Placeholder passwords refused in production.
     *
     * @var list<string>
     */
    private const array PLACEHOLDER_PASSWORDS = ['password', 'change-me', 'secret'];

    /**
     * Create the super admin from SUPER_ADMIN_* (config/fighthub.php), idempotently.
     *
     * An existing account keeps its password, so re-seeding never resets it.
     */
    public function run(): void
    {
        ['name' => $name, 'email' => $email, 'password' => $password] = config('fighthub.super_admin');

        if (blank($email) || blank($password)) {
            throw new RuntimeException('SUPER_ADMIN_EMAIL et SUPER_ADMIN_PASSWORD doivent être définis dans le fichier .env.');
        }

        if (app()->isProduction() && in_array($password, self::PLACEHOLDER_PASSWORDS, true)) {
            throw new RuntimeException('Choisissez un vrai mot de passe pour SUPER_ADMIN_PASSWORD avant de lancer le seeder en production.');
        }

        $admin = User::query()->firstOrNew(['email' => $email]);

        $admin->forceFill([
            'name' => $name ?: 'Super Admin',
            'role' => UserRole::SuperAdmin,
            'club_id' => null,
        ]);

        if (! $admin->exists) {
            $admin->forceFill(['password' => $password, 'email_verified_at' => now()]);
        }

        $admin->save();
    }
}

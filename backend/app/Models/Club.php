<?php

namespace App\Models;

use App\Enums\UserRole;
use App\Models\Concerns\HasUniqueSlug;
use App\Support\ImageStorage;
use Database\Factories\ClubFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['name', 'slug', 'city', 'phone', 'logo_path'])]
class Club extends Model
{
    /** @use HasFactory<ClubFactory> */
    use HasFactory, HasUniqueSlug;

    /**
     * Delete the logo file with the club.
     */
    protected static function booted(): void
    {
        static::deleted(fn (Club $club) => app(ImageStorage::class)->delete($club->logo_path));
    }

    /**
     * Determine whether the club still has coaches, fighters (archived included) or
     * registrations, which forbid deleting it.
     */
    public function hasMembers(): bool
    {
        return $this->coaches()->exists()
            || $this->fighters()->withTrashed()->exists()
            || $this->registrations()->exists();
    }

    /**
     * The coaches who manage the club.
     *
     * @return HasMany<User, $this>
     */
    public function coaches(): HasMany
    {
        return $this->hasMany(User::class)->where('role', UserRole::Coach);
    }

    /**
     * The club's fighters (soft-deleted ones excluded by default).
     *
     * @return HasMany<Fighter, $this>
     */
    public function fighters(): HasMany
    {
        return $this->hasMany(Fighter::class);
    }

    /**
     * The invite codes generated for the club.
     *
     * @return HasMany<InviteCode, $this>
     */
    public function inviteCodes(): HasMany
    {
        return $this->hasMany(InviteCode::class);
    }

    /**
     * The tournament registrations made under this club (club snapshot).
     *
     * @return HasMany<Registration, $this>
     */
    public function registrations(): HasMany
    {
        return $this->hasMany(Registration::class);
    }
}

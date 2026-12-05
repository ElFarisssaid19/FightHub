<?php

namespace App\Models;

use App\Enums\FighterLevel;
use App\Enums\Sex;
use App\Enums\TournamentStatus;
use App\Support\ImageStorage;
use Carbon\CarbonInterface;
use Database\Factories\FighterFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Carbon;

#[Fillable([
    'club_id', 'first_name', 'last_name', 'birth_date', 'sex', 'weight_kg', 'height_cm', 'level',
    'license_number', 'photo_path', 'wins', 'losses', 'draws', 'notes',
])]
class Fighter extends Model
{
    /** @use HasFactory<FighterFactory> */
    use HasFactory, SoftDeletes;

    /**
     * Delete the photo files when the fighter is removed for good (archiving keeps them).
     */
    protected static function booted(): void
    {
        static::forceDeleted(fn (Fighter $fighter) => app(ImageStorage::class)->delete($fighter->photo_path));
    }

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'birth_date' => 'date',
            'sex' => Sex::class,
            'level' => FighterLevel::class,
            'weight_kg' => 'decimal:2',
            'height_cm' => 'integer',
            'wins' => 'integer',
            'losses' => 'integer',
            'draws' => 'integer',
        ];
    }

    /**
     * The fighter's current club.
     *
     * @return BelongsTo<Club, $this>
     */
    public function club(): BelongsTo
    {
        return $this->belongsTo(Club::class);
    }

    /**
     * The fighter's tournament registrations.
     *
     * @return HasMany<Registration, $this>
     */
    public function registrations(): HasMany
    {
        return $this->hasMany(Registration::class);
    }

    /**
     * "First Last".
     *
     * @return Attribute<string, never>
     */
    protected function fullName(): Attribute
    {
        return Attribute::get(fn (): string => trim("{$this->first_name} {$this->last_name}"));
    }

    /**
     * Age today, in the application timezone (Africa/Casablanca).
     *
     * @return Attribute<int, never>
     */
    protected function age(): Attribute
    {
        return Attribute::get(fn (): int => $this->ageOn(now()));
    }

    /**
     * Record as "wins-losses-draws", e.g. "12-3-1".
     *
     * @return Attribute<string, never>
     */
    protected function record(): Attribute
    {
        return Attribute::get(fn (): string => "{$this->wins}-{$this->losses}-{$this->draws}");
    }

    /**
     * Age in full years on the given date (e.g. a tournament's start date).
     *
     * The date is read in the application timezone. A fighter born on February 29 turns
     * one year older on March 1 in non-leap years.
     */
    public function ageOn(CarbonInterface|string $date): int
    {
        $on = Carbon::parse($date)->setTimezone(config('app.timezone'));
        $birthDate = $this->birth_date;

        $age = $on->year - $birthDate->year;

        if ($on->format('md') < $birthDate->format('md')) {
            $age--;
        }

        return max($age, 0);
    }

    /**
     * The first registration of the fighter in a tournament that is not completed yet.
     */
    public function pendingTournamentRegistration(): ?Registration
    {
        return $this->registrations()
            ->with('tournament:id,name,status')
            ->whereHas('tournament', fn (Builder $query) => $query->where('status', '!=', TournamentStatus::Completed))
            ->first();
    }

    /**
     * Scope a query to the fighters whose age today is within the bounds (inclusive).
     */
    #[Scope]
    protected function agedBetween(Builder $query, ?int $minAge, ?int $maxAge): void
    {
        $today = Carbon::today(config('app.timezone'));

        if ($minAge !== null) {
            $query->whereDate('birth_date', '<=', $today->copy()->subYears($minAge));
        }

        if ($maxAge !== null) {
            $query->whereDate('birth_date', '>', $today->copy()->subYears($maxAge + 1));
        }
    }

    /**
     * Scope a query to the fighters with this first name, last name and birth date
     * (case-insensitive), archived ones included.
     */
    #[Scope]
    protected function sameIdentity(Builder $query, string $firstName, string $lastName, string $birthDate): void
    {
        $query->withTrashed()
            ->whereRaw('lower(first_name) = ?', [mb_strtolower($firstName)])
            ->whereRaw('lower(last_name) = ?', [mb_strtolower($lastName)])
            ->whereDate('birth_date', $birthDate);
    }

    /**
     * Scope a query to the fighters of a club.
     */
    #[Scope]
    protected function forClub(Builder $query, Club|int $club): void
    {
        $query->where('club_id', $club instanceof Club ? $club->getKey() : $club);
    }

    /**
     * Scope a query to fighters whose name or license number contains every word of the term.
     */
    #[Scope]
    protected function search(Builder $query, ?string $term): void
    {
        $words = preg_split('/\s+/', trim((string) $term), -1, PREG_SPLIT_NO_EMPTY);

        foreach ($words as $word) {
            $query->where(fn (Builder $query) => $query
                ->where('first_name', 'like', "%{$word}%")
                ->orWhere('last_name', 'like', "%{$word}%")
                ->orWhere('license_number', 'like', "%{$word}%"));
        }
    }
}

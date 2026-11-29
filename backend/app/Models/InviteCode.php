<?php

namespace App\Models;

use App\Enums\InviteCodeStatus;
use Closure;
use Database\Factories\InviteCodeFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['code', 'club_id', 'created_by', 'expires_at'])]
class InviteCode extends Model
{
    /** @use HasFactory<InviteCodeFactory> */
    use HasFactory;

    /**
     * Characters allowed in a code: uppercase, without the ambiguous 0/O and 1/I.
     */
    public const string ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

    /**
     * Expected format of a code, e.g. FH-7KQ2-M9XT.
     */
    public const string PATTERN = '/^FH-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{4}-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{4}$/';

    /**
     * Custom random code generator (tests only).
     */
    protected static ?Closure $randomCodeGenerator = null;

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'used_at' => 'datetime',
            'expires_at' => 'datetime',
            'revoked_at' => 'datetime',
        ];
    }

    /**
     * The club a coach joins with this code.
     *
     * @return BelongsTo<Club, $this>
     */
    public function club(): BelongsTo
    {
        return $this->belongsTo(Club::class);
    }

    /**
     * The super admin who generated the code.
     *
     * @return BelongsTo<User, $this>
     */
    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    /**
     * The coach who signed up with the code.
     *
     * @return BelongsTo<User, $this>
     */
    public function usedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'used_by');
    }

    /**
     * Generate a random code that no other invite code uses yet.
     */
    public static function generateCode(): string
    {
        do {
            $code = static::randomCode();
        } while (static::query()->where('code', $code)->exists());

        return $code;
    }

    /**
     * Generate a random code in the FH-XXXX-XXXX format (uniqueness not checked).
     */
    public static function randomCode(): string
    {
        if (static::$randomCodeGenerator) {
            return (static::$randomCodeGenerator)();
        }

        $characters = '';

        for ($i = 0; $i < 8; $i++) {
            $characters .= self::ALPHABET[random_int(0, strlen(self::ALPHABET) - 1)];
        }

        return 'FH-'.substr($characters, 0, 4).'-'.substr($characters, 4, 4);
    }

    /**
     * Replace the random code generator (pass null to restore the default).
     */
    public static function generateRandomCodesUsing(?Closure $generator): void
    {
        static::$randomCodeGenerator = $generator;
    }

    /**
     * Determine whether a coach can still sign up with this code.
     */
    public function isUsable(): bool
    {
        return $this->used_at === null
            && $this->revoked_at === null
            && ($this->expires_at === null || $this->expires_at->isFuture());
    }

    /**
     * Mark the code as used by the given user.
     *
     * The update is atomic and only applies to a code that is still usable, so two sign-ups
     * racing for the same code cannot both succeed. Returns false if the code was not usable.
     */
    public function markAsUsed(User $user): bool
    {
        $usedAt = now();

        $updated = static::query()
            ->whereKey($this->getKey())
            ->usable()
            ->update(['used_by' => $user->getKey(), 'used_at' => $usedAt, 'updated_at' => $usedAt]);

        if ($updated === 0) {
            return false;
        }

        $this->refresh();

        return true;
    }

    /**
     * Revoke the code so nobody can sign up with it anymore.
     */
    public function revoke(): void
    {
        if ($this->revoked_at === null) {
            $this->forceFill(['revoked_at' => now()])->save();
        }
    }

    /**
     * Get the computed status of the code (used, then revoked, then expired, otherwise usable).
     */
    public function status(): InviteCodeStatus
    {
        return match (true) {
            $this->used_at !== null => InviteCodeStatus::Used,
            $this->revoked_at !== null => InviteCodeStatus::Revoked,
            $this->expires_at !== null && ! $this->expires_at->isFuture() => InviteCodeStatus::Expired,
            default => InviteCodeStatus::Usable,
        };
    }

    /**
     * Build the SPA sign-up link that pre-fills this code.
     */
    public function registrationUrl(): string
    {
        return config('fighthub.spa_url').'/register?code='.urlencode($this->code);
    }

    /**
     * Scope a query to codes in the given computed status (same precedence as status()).
     */
    #[Scope]
    protected function withStatus(Builder $query, InviteCodeStatus $status): void
    {
        match ($status) {
            InviteCodeStatus::Usable => $query->usable(),
            InviteCodeStatus::Used => $query->whereNotNull('used_at'),
            InviteCodeStatus::Revoked => $query->whereNull('used_at')->whereNotNull('revoked_at'),
            InviteCodeStatus::Expired => $query->whereNull('used_at')
                ->whereNull('revoked_at')
                ->whereNotNull('expires_at')
                ->where('expires_at', '<=', now()),
        };
    }

    /**
     * Scope a query to codes that are not used, not revoked and not expired.
     */
    #[Scope]
    protected function usable(Builder $query): void
    {
        $query->whereNull('used_at')
            ->whereNull('revoked_at')
            ->where(fn (Builder $query) => $query->whereNull('expires_at')->orWhere('expires_at', '>', now()));
    }
}

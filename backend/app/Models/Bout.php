<?php

namespace App\Models;

use App\Enums\BoutMethod;
use App\Enums\BoutStatus;
use App\Enums\Corner;
use Database\Factories\BoutFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable([
    'tournament_id', 'category_id', 'round', 'position', 'red_registration_id', 'blue_registration_id',
    'winner_registration_id', 'method', 'status', 'next_bout_id', 'next_corner', 'completed_at', 'notes',
])]
class Bout extends Model
{
    /** @use HasFactory<BoutFactory> */
    use HasFactory;

    /**
     * The model's default values for attributes (mirrors the column default).
     *
     * @var array<string, mixed>
     */
    protected $attributes = [
        'status' => 'pending',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'round' => 'integer',
            'position' => 'integer',
            'method' => BoutMethod::class,
            'status' => BoutStatus::class,
            'next_corner' => Corner::class,
            'completed_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<Tournament, $this>
     */
    public function tournament(): BelongsTo
    {
        return $this->belongsTo(Tournament::class);
    }

    /**
     * @return BelongsTo<Category, $this>
     */
    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    /**
     * Fighter in the red corner.
     *
     * @return BelongsTo<Registration, $this>
     */
    public function red(): BelongsTo
    {
        return $this->belongsTo(Registration::class, 'red_registration_id');
    }

    /**
     * Fighter in the blue corner.
     *
     * @return BelongsTo<Registration, $this>
     */
    public function blue(): BelongsTo
    {
        return $this->belongsTo(Registration::class, 'blue_registration_id');
    }

    /**
     * @return BelongsTo<Registration, $this>
     */
    public function winner(): BelongsTo
    {
        return $this->belongsTo(Registration::class, 'winner_registration_id');
    }

    /**
     * The bout the winner moves on to (null for the final).
     *
     * @return BelongsTo<Bout, $this>
     */
    public function nextBout(): BelongsTo
    {
        return $this->belongsTo(Bout::class, 'next_bout_id');
    }

    /**
     * The bouts whose winners move on to this bout.
     *
     * @return HasMany<Bout, $this>
     */
    public function previousBouts(): HasMany
    {
        return $this->hasMany(Bout::class, 'next_bout_id');
    }

    /**
     * Determine whether the bout is a bye (one fighter goes through without fighting).
     */
    public function isBye(): bool
    {
        return $this->status === BoutStatus::Bye;
    }

    /**
     * The losing registration, or null if there is no winner yet or the bout is a bye.
     */
    public function loser(): ?Registration
    {
        if ($this->isBye() || $this->winner_registration_id === null) {
            return null;
        }

        return match ($this->cornerOf($this->winner_registration_id)) {
            Corner::Red => $this->blue,
            Corner::Blue => $this->red,
            default => null,
        };
    }

    /**
     * The corner of a registration in this bout, or null if it does not fight in it.
     */
    public function cornerOf(Registration|int $registration): ?Corner
    {
        $id = (int) ($registration instanceof Registration ? $registration->getKey() : $registration);

        return match (true) {
            $this->red_registration_id !== null && $id === (int) $this->red_registration_id => Corner::Red,
            $this->blue_registration_id !== null && $id === (int) $this->blue_registration_id => Corner::Blue,
            default => null,
        };
    }
}

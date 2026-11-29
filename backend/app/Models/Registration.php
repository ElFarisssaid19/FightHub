<?php

namespace App\Models;

use App\Enums\RegistrationStatus;
use Database\Factories\RegistrationFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'tournament_id', 'fighter_id', 'club_id', 'category_id', 'declared_weight_kg', 'weighed_weight_kg',
    'weighed_at', 'status', 'registered_by',
])]
class Registration extends Model
{
    /** @use HasFactory<RegistrationFactory> */
    use HasFactory;

    /**
     * The model's default values for attributes (mirrors the column default).
     *
     * @var array<string, mixed>
     */
    protected $attributes = [
        'status' => 'registered',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'declared_weight_kg' => 'decimal:2',
            'weighed_weight_kg' => 'decimal:2',
            'weighed_at' => 'datetime',
            'status' => RegistrationStatus::class,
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
     * The fighter, including soft-deleted ones so past tournaments keep their history.
     *
     * @return BelongsTo<Fighter, $this>
     */
    public function fighter(): BelongsTo
    {
        return $this->belongsTo(Fighter::class)->withTrashed();
    }

    /**
     * The fighter's club at registration time (snapshot).
     *
     * @return BelongsTo<Club, $this>
     */
    public function club(): BelongsTo
    {
        return $this->belongsTo(Club::class);
    }

    /**
     * @return BelongsTo<Category, $this>
     */
    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    /**
     * The coach (or super admin) who registered the fighter.
     *
     * @return BelongsTo<User, $this>
     */
    public function registeredBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'registered_by');
    }

    /**
     * Weight that counts: the weigh-in weight when present, else the declared weight.
     *
     * @return Attribute<string, never>
     */
    protected function effectiveWeightKg(): Attribute
    {
        return Attribute::get(fn (): string => $this->weighed_weight_kg ?? $this->declared_weight_kg);
    }
}

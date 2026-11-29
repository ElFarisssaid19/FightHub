<?php

namespace App\Models;

use App\Enums\Discipline;
use App\Enums\TournamentStatus;
use App\Models\Concerns\HasUniqueSlug;
use Database\Factories\TournamentFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable([
    'name', 'slug', 'discipline', 'city', 'venue', 'starts_on', 'ends_on', 'registration_deadline',
    'weigh_in_tolerance_kg', 'status', 'description', 'created_by',
])]
class Tournament extends Model
{
    /** @use HasFactory<TournamentFactory> */
    use HasFactory, HasUniqueSlug;

    /**
     * The model's default values for attributes (mirrors the column defaults).
     *
     * @var array<string, mixed>
     */
    protected $attributes = [
        'status' => 'draft',
        'weigh_in_tolerance_kg' => '0.00',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'discipline' => Discipline::class,
            'status' => TournamentStatus::class,
            'starts_on' => 'date',
            'ends_on' => 'date',
            'registration_deadline' => 'datetime',
            'weigh_in_tolerance_kg' => 'decimal:2',
        ];
    }

    /**
     * The super admin who created the tournament.
     *
     * @return BelongsTo<User, $this>
     */
    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    /**
     * @return HasMany<Category, $this>
     */
    public function categories(): HasMany
    {
        return $this->hasMany(Category::class);
    }

    /**
     * @return HasMany<Registration, $this>
     */
    public function registrations(): HasMany
    {
        return $this->hasMany(Registration::class);
    }

    /**
     * @return HasMany<Bout, $this>
     */
    public function bouts(): HasMany
    {
        return $this->hasMany(Bout::class);
    }

    /**
     * Find the category a fighter belongs to at the given weight.
     *
     * The age that counts is the fighter's age on the tournament's start date. When several
     * categories match, the first one by sort_order wins. Uses the loaded categories when
     * the relation is already loaded (handy when placing many fighters).
     */
    public function findCategoryFor(Fighter $fighter, string|int|float $weight): ?Category
    {
        $age = $fighter->ageOn($this->starts_on);

        $categories = $this->relationLoaded('categories')
            ? $this->categories
            : $this->categories()->where('sex', $fighter->sex)->get();

        return $categories
            ->sortBy([['sort_order', 'asc'], ['id', 'asc']])
            ->first(fn (Category $category): bool => $category->matches($fighter->sex, $age, $weight));
    }

    /**
     * Scope a query to tournaments in one of the given statuses.
     */
    #[Scope]
    protected function withStatus(Builder $query, TournamentStatus ...$statuses): void
    {
        $query->whereIn('status', $statuses);
    }

    /**
     * Scope a query to tournaments open for registration.
     */
    #[Scope]
    protected function openForRegistration(Builder $query): void
    {
        $query->where('status', TournamentStatus::RegistrationOpen);
    }

    /**
     * Scope a query to tournaments visible to coaches (everything but drafts).
     */
    #[Scope]
    protected function published(Builder $query): void
    {
        $query->where('status', '!=', TournamentStatus::Draft);
    }
}

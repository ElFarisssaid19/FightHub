<?php

namespace App\Models;

use App\Enums\Sex;
use App\Support\Weight;
use Database\Factories\CategoryFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['tournament_id', 'name', 'sex', 'age_min', 'age_max', 'weight_min', 'weight_max', 'sort_order'])]
class Category extends Model
{
    /** @use HasFactory<CategoryFactory> */
    use HasFactory;

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'sex' => Sex::class,
            'age_min' => 'integer',
            'age_max' => 'integer',
            'weight_min' => 'decimal:2',
            'weight_max' => 'decimal:2',
            'sort_order' => 'integer',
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
     * Human-readable rules, e.g. "Masculin · 15-16 ans · -60 kg".
     *
     * @return Attribute<string, never>
     */
    protected function label(): Attribute
    {
        return Attribute::get(fn (): string => implode(' · ', [
            $this->sex->label(),
            $this->age_min === $this->age_max ? "{$this->age_min} ans" : "{$this->age_min}-{$this->age_max} ans",
            $this->weight_label,
        ]));
    }

    /**
     * Weight class, e.g. "-60 kg", "+91 kg" (open class) or "Toutes catégories" (no limits).
     *
     * @return Attribute<string, never>
     */
    protected function weightLabel(): Attribute
    {
        return Attribute::get(function (): string {
            if ($this->weight_max !== null) {
                return '-'.Weight::format($this->weight_max).' kg';
            }

            if ($this->weight_min !== null) {
                return '+'.Weight::format($this->weight_min).' kg';
            }

            return 'Toutes catégories';
        });
    }

    /**
     * Determine whether a fighter of this sex, age and weight belongs to the category.
     *
     * Ages are inclusive. weight_min is exclusive and weight_max inclusive, so a "-60 kg"
     * category after "-55 kg" accepts more than 55.00 and up to 60.00 kg. A null bound
     * means no limit on that side (weight_max null is the open class, e.g. "+91 kg").
     */
    public function matches(Sex $sex, int $age, string|int|float $weight): bool
    {
        if ($sex !== $this->sex || $age < $this->age_min || $age > $this->age_max) {
            return false;
        }

        $weight = Weight::toHundredths($weight);

        if ($this->weight_min !== null && $weight <= Weight::toHundredths($this->weight_min)) {
            return false;
        }

        return $this->weight_max === null || $weight <= Weight::toHundredths($this->weight_max);
    }
}

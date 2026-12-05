<?php

namespace App\Http\Resources;

use App\Models\Registration;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * A tournament registration seen from the fighter's profile.
 *
 * @mixin Registration
 */
class FighterRegistrationResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'status' => $this->status->value,
            'status_label' => $this->status->label(),
            'declared_weight_kg' => (float) $this->declared_weight_kg,
            'weighed_weight_kg' => $this->weighed_weight_kg === null ? null : (float) $this->weighed_weight_kg,
            'weighed_at' => $this->weighed_at?->toIso8601String(),
            'tournament' => [
                'id' => $this->tournament->id,
                'name' => $this->tournament->name,
                'city' => $this->tournament->city,
                'starts_on' => $this->tournament->starts_on?->toDateString(),
                'ends_on' => $this->tournament->ends_on?->toDateString(),
                'status' => $this->tournament->status->value,
                'status_label' => $this->tournament->status->label(),
            ],
            'category' => $this->category ? [
                'id' => $this->category->id,
                'name' => $this->category->name,
            ] : null,
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}

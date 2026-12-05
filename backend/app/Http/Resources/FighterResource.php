<?php

namespace App\Http\Resources;

use App\Models\Fighter;
use App\Support\ImageStorage;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Fighter
 */
class FighterResource extends JsonResource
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
            'first_name' => $this->first_name,
            'last_name' => $this->last_name,
            'full_name' => $this->full_name,
            'birth_date' => $this->birth_date->toDateString(),
            'age' => $this->age,
            'sex' => $this->sex->value,
            'sex_label' => $this->sex->label(),
            'weight_kg' => (float) $this->weight_kg,
            'height_cm' => $this->height_cm,
            'level' => $this->level->value,
            'level_label' => $this->level->label(),
            'license_number' => $this->license_number,
            'photo_url' => ImageStorage::url($this->photo_path),
            'photo_thumb_url' => $this->photo_path ? ImageStorage::url(ImageStorage::thumbnailPath($this->photo_path)) : null,
            'record' => [
                'wins' => $this->wins,
                'losses' => $this->losses,
                'draws' => $this->draws,
                'text' => $this->record,
            ],
            'club' => $this->whenLoaded('club', fn (): array => [
                'id' => $this->club->id,
                'name' => $this->club->name,
                'city' => $this->club->city,
                'logo_url' => ImageStorage::url($this->club->logo_path),
            ]),
            'notes' => $this->notes,
            'archived_at' => $this->deleted_at?->toIso8601String(),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}

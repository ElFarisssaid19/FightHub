<?php

namespace App\Http\Resources;

use App\Models\Club;
use App\Support\ImageStorage;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Club
 */
class ClubResource extends JsonResource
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
            'name' => $this->name,
            'slug' => $this->slug,
            'city' => $this->city,
            'phone' => $this->phone,
            'logo_url' => ImageStorage::url($this->logo_path),
            'counts' => [
                'coaches' => $this->whenCounted('coaches'),
                'active_coaches' => $this->whenCounted('active_coaches'),
                'fighters' => $this->whenCounted('fighters'),
                'archived_fighters' => $this->whenCounted('archived_fighters'),
                'usable_invite_codes' => $this->whenCounted('usable_invite_codes'),
            ],
            'coaches' => UserResource::collection($this->whenLoaded('coaches')),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}

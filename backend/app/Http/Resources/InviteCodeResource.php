<?php

namespace App\Http\Resources;

use App\Enums\InviteCodeStatus;
use App\Models\InviteCode;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin InviteCode
 */
class InviteCodeResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $status = $this->status();

        return [
            'id' => $this->id,
            'code' => $this->code,
            'status' => $status->value,
            'status_label' => $status->label(),
            'registration_url' => $status === InviteCodeStatus::Usable ? $this->registrationUrl() : null,
            'club' => $this->whenLoaded('club', fn (): array => [
                'id' => $this->club->id,
                'name' => $this->club->name,
                'city' => $this->club->city,
            ]),
            'creator' => $this->whenLoaded('creator', fn (): ?array => $this->creator ? [
                'id' => $this->creator->id,
                'name' => $this->creator->name,
            ] : null),
            'used_by' => $this->whenLoaded('usedBy', fn (): ?array => $this->usedBy ? [
                'id' => $this->usedBy->id,
                'name' => $this->usedBy->name,
                'email' => $this->usedBy->email,
            ] : null),
            'used_at' => $this->used_at?->toIso8601String(),
            'expires_at' => $this->expires_at?->toIso8601String(),
            'revoked_at' => $this->revoked_at?->toIso8601String(),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}

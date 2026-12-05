<?php

namespace App\Http\Requests\Clubs;

use App\Models\Club;

/**
 * Update every detail of a club (super admin), same rules as the creation.
 */
class UpdateClubRequest extends StoreClubRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        /** @var Club $club */
        $club = $this->route('club');

        return $this->user()->can('update', $club);
    }
}

<?php

namespace App\Http\Requests\Fighters;

use App\Models\Fighter;
use Illuminate\Auth\Access\Response;
use Illuminate\Support\Facades\Gate;

/**
 * Update a fighter (same rules as the creation). The super admin may move the fighter
 * to another club; a coach can never change the club. The photo has its own endpoint.
 */
class UpdateFighterRequest extends StoreFighterRequest
{
    /**
     * Determine if the user is authorized to make this request (a fighter of another
     * club is a 404 for a coach).
     */
    public function authorize(): Response
    {
        /** @var Fighter $fighter */
        $fighter = $this->route('fighter');

        return Gate::forUser($this->user())->inspect('update', $fighter);
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            ...parent::rules(),
            'photo' => ['prohibited'],
        ];
    }

    /**
     * Get custom messages for validator errors.
     *
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            ...parent::messages(),
            'photo.prohibited' => 'Envoyez la photo avec POST /api/fighters/{id}/photo.',
        ];
    }

    /**
     * The club stays the same unless the super admin sends another one.
     */
    protected function clubIsRequired(): bool
    {
        return false;
    }
}

<?php

namespace App\Http\Requests\Admin;

use App\Models\InviteCode;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * Generate invite codes for an existing club (club_id) or for a club created
 * on the fly (new_club: name + city). Exactly one of the two is required.
 */
class StoreInviteCodesRequest extends FormRequest
{
    /**
     * Maximum number of codes generated at once.
     */
    public const int MAX_QUANTITY = 20;

    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return $this->user()->can('create', InviteCode::class);
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'club_id' => ['nullable', 'required_without:new_club', 'prohibits:new_club', 'integer', Rule::exists('clubs', 'id')],
            'new_club' => ['nullable', 'required_without:club_id', 'array:name,city'],
            'new_club.name' => [
                'required_with:new_club',
                'string',
                'min:2',
                'max:255',
                Rule::unique('clubs', 'name')->where('city', $this->input('new_club.city')),
            ],
            'new_club.city' => ['required_with:new_club', 'string', 'min:2', 'max:100'],
            'quantity' => ['required', 'integer', 'min:1', 'max:'.self::MAX_QUANTITY],
            'expires_at' => ['nullable', 'date_format:Y-m-d', 'after_or_equal:today'],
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
            'club_id.required_without' => 'Choisissez un club ou créez-en un nouveau.',
            'new_club.required_without' => 'Choisissez un club ou créez-en un nouveau.',
            'club_id.prohibits' => 'Choisissez un club existant ou un nouveau club, pas les deux.',
            'new_club.name.unique' => 'Ce club existe déjà dans cette ville : choisissez-le dans la liste.',
            'expires_at.after_or_equal' => 'La date d’expiration doit être aujourd’hui ou plus tard.',
            'expires_at.date_format' => 'La date d’expiration doit être une date valide (AAAA-MM-JJ).',
        ];
    }

    /**
     * Get custom attributes for validator errors.
     *
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'club_id' => 'club',
            'new_club' => 'nouveau club',
            'new_club.name' => 'nom du club',
            'new_club.city' => 'ville',
            'quantity' => 'nombre de codes',
            'expires_at' => 'date d’expiration',
        ];
    }

    /**
     * Prepare the data for validation.
     */
    protected function prepareForValidation(): void
    {
        $newClub = $this->input('new_club');

        if (is_array($newClub)) {
            $this->merge(['new_club' => array_map(
                fn (mixed $value): mixed => is_string($value) ? trim($value) : $value,
                $newClub,
            )]);
        }
    }
}

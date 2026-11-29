<?php

namespace App\Http\Requests\Admin;

use App\Enums\InviteCodeStatus;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * Filters of the invite code list (all optional).
 */
class IndexInviteCodesRequest extends FormRequest
{
    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'status' => ['nullable', Rule::enum(InviteCodeStatus::class)],
            'club_id' => ['nullable', 'integer', Rule::exists('clubs', 'id')],
            'search' => ['nullable', 'string', 'max:100'],
            'per_page' => ['nullable', 'integer', 'min:5', 'max:50'],
            'page' => ['nullable', 'integer', 'min:1'],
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
            'status' => 'statut',
            'club_id' => 'club',
            'search' => 'recherche',
            'per_page' => 'nombre par page',
            'page' => 'page',
        ];
    }
}

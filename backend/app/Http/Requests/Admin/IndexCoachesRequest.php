<?php

namespace App\Http\Requests\Admin;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * Filters of the coach list (all optional).
 */
class IndexCoachesRequest extends FormRequest
{
    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'search' => ['nullable', 'string', 'max:100'],
            'club_id' => ['nullable', 'integer', Rule::exists('clubs', 'id')],
            'status' => ['nullable', Rule::in(['active', 'deactivated'])],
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
            'search' => 'recherche',
            'club_id' => 'club',
            'status' => 'statut',
            'per_page' => 'nombre par page',
            'page' => 'page',
        ];
    }
}

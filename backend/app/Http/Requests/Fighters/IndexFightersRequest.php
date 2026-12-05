<?php

namespace App\Http\Requests\Fighters;

use App\Enums\FighterLevel;
use App\Enums\Sex;
use App\Models\Fighter;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * Filters, sort and pagination of the fighter list (all optional). `club_id` is only
 * applied for the super admin: a coach always sees their own club.
 */
class IndexFightersRequest extends FormRequest
{
    public const array SORTS = ['name', 'age', 'weight', 'record', 'newest'];

    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return $this->user()->can('viewAny', Fighter::class);
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'search' => ['nullable', 'string', 'max:100'],
            'sex' => ['nullable', Rule::enum(Sex::class)],
            'level' => ['nullable', Rule::enum(FighterLevel::class)],
            'age_min' => ['nullable', 'integer', 'min:0', 'max:99'],
            'age_max' => ['nullable', 'integer', 'min:0', 'max:99', 'gte:age_min'],
            'weight_min' => ['nullable', 'numeric', 'min:0', 'max:300'],
            'weight_max' => ['nullable', 'numeric', 'min:0', 'max:300', 'gte:weight_min'],
            'club_id' => ['nullable', 'integer', Rule::exists('clubs', 'id')],
            'archived' => ['nullable', Rule::in(['only', 'without'])],
            'sort' => ['nullable', Rule::in(self::SORTS)],
            'direction' => ['nullable', Rule::in(['asc', 'desc'])],
            'per_page' => ['nullable', 'integer', 'min:5', 'max:48'],
            'page' => ['nullable', 'integer', 'min:1'],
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
            'age_max.gte' => 'L’âge maximum doit être supérieur ou égal à l’âge minimum.',
            'weight_max.gte' => 'Le poids maximum doit être supérieur ou égal au poids minimum.',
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
            'sex' => 'sexe',
            'level' => 'niveau',
            'age_min' => 'âge minimum',
            'age_max' => 'âge maximum',
            'weight_min' => 'poids minimum',
            'weight_max' => 'poids maximum',
            'club_id' => 'club',
            'archived' => 'archives',
            'sort' => 'tri',
            'direction' => 'ordre',
            'per_page' => 'nombre par page',
            'page' => 'page',
        ];
    }

    /**
     * Prepare the data for validation ("62,5" accepted as 62.5 kg).
     */
    protected function prepareForValidation(): void
    {
        foreach (['weight_min', 'weight_max'] as $field) {
            if (is_string($this->input($field))) {
                $this->merge([$field => str_replace(',', '.', $this->input($field))]);
            }
        }
    }
}

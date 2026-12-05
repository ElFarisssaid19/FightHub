<?php

namespace App\Http\Requests\Fighters;

use App\Enums\FighterLevel;
use App\Enums\Sex;
use App\Http\Requests\Concerns\ValidatesImageUpload;
use App\Models\Fighter;
use Illuminate\Auth\Access\Response;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

/**
 * Create a fighter. A coach's fighter always joins the coach's club (club_id is never
 * read from a coach's request); the super admin must choose the club. The optional
 * photo may be sent in the same multipart request.
 */
class StoreFighterRequest extends FormRequest
{
    use ValidatesImageUpload;

    public const int MIN_AGE = 6;

    public const int MAX_AGE = 60;

    public const int MIN_WEIGHT = 20;

    public const int MAX_WEIGHT = 150;

    public const int MIN_HEIGHT = 100;

    public const int MAX_HEIGHT = 230;

    /**
     * Letters (accents included), spaces, hyphens and apostrophes; starts and ends with a letter.
     */
    protected const string NAME_PATTERN = "/^\\pL[\\pL\\pM '’\\-]*\\pL$/u";

    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): Response
    {
        return Gate::forUser($this->user())->inspect('create', Fighter::class);
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $today = Carbon::today(config('app.timezone'));

        return [
            'club_id' => $this->user()->isSuperAdmin()
                ? [$this->clubIsRequired() ? 'required' : 'sometimes', 'integer', Rule::exists('clubs', 'id')]
                : ['exclude'],
            'first_name' => ['required', 'string', 'min:2', 'max:100', 'regex:'.self::NAME_PATTERN],
            'last_name' => ['required', 'string', 'min:2', 'max:100', 'regex:'.self::NAME_PATTERN],
            'birth_date' => [
                'required',
                'date_format:Y-m-d',
                'before_or_equal:'.$today->copy()->subYears(self::MIN_AGE)->toDateString(),
                'after:'.$today->copy()->subYears(self::MAX_AGE + 1)->toDateString(),
            ],
            'sex' => ['required', Rule::enum(Sex::class)],
            'weight_kg' => ['required', 'numeric', 'decimal:0,2', 'between:'.self::MIN_WEIGHT.','.self::MAX_WEIGHT],
            'height_cm' => ['nullable', 'integer', 'between:'.self::MIN_HEIGHT.','.self::MAX_HEIGHT],
            'level' => ['required', Rule::enum(FighterLevel::class)],
            'license_number' => [
                'nullable',
                'string',
                'max:50',
                Rule::unique('fighters', 'license_number')->ignore($this->route('fighter')),
            ],
            'wins' => ['nullable', 'integer', 'min:0', 'max:999'],
            'losses' => ['nullable', 'integer', 'min:0', 'max:999'],
            'draws' => ['nullable', 'integer', 'min:0', 'max:999'],
            'notes' => ['nullable', 'string', 'max:2000'],
            'photo' => ['nullable', ...$this->imageRules()],
        ];
    }

    /**
     * The same first name, last name and birth date cannot exist twice, in any club,
     * archived fighters included. The message names the club that has the fighter.
     *
     * @return array<int, callable(Validator): void>
     */
    public function after(): array
    {
        return [
            function (Validator $validator): void {
                if ($validator->errors()->hasAny(['first_name', 'last_name', 'birth_date'])) {
                    return;
                }

                $duplicate = Fighter::query()
                    ->sameIdentity($this->input('first_name'), $this->input('last_name'), $this->input('birth_date'))
                    ->when($this->route('fighter'), fn ($query, Fighter $fighter) => $query->whereKeyNot($fighter->getKey()))
                    ->with('club:id,name,city')
                    ->first();

                if ($duplicate) {
                    $validator->errors()->add('first_name', sprintf(
                        'Ce combattant existe déjà au club %s (%s)%s.',
                        $duplicate->club->name,
                        $duplicate->club->city,
                        $duplicate->trashed() ? ', dans les fiches archivées' : '',
                    ));
                }
            },
        ];
    }

    /**
     * Get custom messages for validator errors.
     *
     * @return array<string, string>
     */
    public function messages(): array
    {
        $age = 'L’âge doit être compris entre '.self::MIN_AGE.' et '.self::MAX_AGE.' ans.';

        return [
            'club_id.required' => 'Choisissez le club du combattant.',
            'first_name.regex' => 'Le prénom ne peut contenir que des lettres, des espaces, des tirets et des apostrophes.',
            'last_name.regex' => 'Le nom ne peut contenir que des lettres, des espaces, des tirets et des apostrophes.',
            'birth_date.date_format' => 'La date de naissance doit être une date valide (AAAA-MM-JJ).',
            'birth_date.before_or_equal' => $age,
            'birth_date.after' => $age,
            'weight_kg.between' => 'Le poids doit être compris entre '.self::MIN_WEIGHT.' et '.self::MAX_WEIGHT.' kg.',
            'weight_kg.decimal' => 'Le poids accepte deux décimales au maximum (exemple : 62,5).',
            'height_cm.between' => 'La taille doit être comprise entre '.self::MIN_HEIGHT.' et '.self::MAX_HEIGHT.' cm.',
            'license_number.unique' => 'Ce numéro de licence est déjà attribué à un autre combattant.',
            ...$this->imageMessages('photo', 'la photo'),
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
            'first_name' => 'prénom',
            'last_name' => 'nom',
            'birth_date' => 'date de naissance',
            'sex' => 'sexe',
            'weight_kg' => 'poids',
            'height_cm' => 'taille',
            'level' => 'niveau',
            'license_number' => 'numéro de licence',
            'wins' => 'victoires',
            'losses' => 'défaites',
            'draws' => 'nuls',
            'notes' => 'notes',
            'photo' => 'photo',
        ];
    }

    /**
     * Prepare the data for validation: trimmed names and texts, empty optional fields
     * as null, "62,5" accepted as 62.5 kg.
     */
    protected function prepareForValidation(): void
    {
        foreach (['first_name', 'last_name'] as $field) {
            if (is_string($this->input($field))) {
                $this->merge([$field => preg_replace('/\s+/u', ' ', trim($this->input($field)))]);
            }
        }

        if (is_string($this->input('weight_kg'))) {
            $this->merge(['weight_kg' => str_replace(',', '.', trim($this->input('weight_kg')))]);
        }

        foreach (['license_number', 'notes', 'height_cm', 'wins', 'losses', 'draws'] as $field) {
            if (is_string($this->input($field))) {
                $value = trim($this->input($field));
                $this->merge([$field => $value === '' ? null : $value]);
            }
        }
    }

    /**
     * The super admin must choose the club of a new fighter.
     */
    protected function clubIsRequired(): bool
    {
        return true;
    }
}

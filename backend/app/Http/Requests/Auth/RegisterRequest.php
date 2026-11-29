<?php

namespace App\Http\Requests\Auth;

use App\Http\Requests\Concerns\ValidatesMoroccanPhone;
use App\Models\InviteCode;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\Validator;

/**
 * Coach sign-up with an invite code. Only these fields are accepted: the role
 * (always coach) and the club (the code's club) never come from the request.
 */
class RegisterRequest extends FormRequest
{
    use ValidatesMoroccanPhone;

    /**
     * Generic error for any unusable code (unknown, used, expired or revoked).
     */
    public const string INVALID_CODE_MESSAGE = 'Ce code d’invitation n’est pas valide. Vérifiez-le ou demandez un nouveau code à l’organisateur.';

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'code' => ['required', 'string', 'max:20'],
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255', Rule::unique('users', 'email')],
            'phone' => ['required', 'string', 'regex:'.self::PHONE_PATTERN],
            'password' => ['required', 'string', 'confirmed', Password::defaults()],
        ];
    }

    /**
     * Report an unusable code with the other field errors (re-checked under a lock on save).
     *
     * @return array<int, callable>
     */
    public function after(): array
    {
        return [
            function (Validator $validator): void {
                if ($validator->errors()->has('code')) {
                    return;
                }

                if (! InviteCode::query()->usable()->where('code', $this->input('code'))->exists()) {
                    $validator->errors()->add('code', self::INVALID_CODE_MESSAGE);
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
        return [
            'phone.regex' => $this->phoneMessage(),
            'email.unique' => 'Un compte existe déjà avec cette adresse e-mail.',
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
            'code' => 'code d’invitation',
            'name' => 'nom complet',
            'email' => 'adresse e-mail',
            'phone' => 'téléphone',
            'password' => 'mot de passe',
        ];
    }

    /**
     * Prepare the data for validation.
     */
    protected function prepareForValidation(): void
    {
        $this->normalizePhone();

        $this->merge(array_filter([
            'code' => is_string($this->input('code')) ? strtoupper(trim($this->input('code'))) : null,
            'email' => is_string($this->input('email')) ? trim($this->input('email')) : null,
            'name' => is_string($this->input('name')) ? trim($this->input('name')) : null,
        ], fn (?string $value): bool => $value !== null));
    }
}

<?php

namespace App\Http\Requests;

use App\Http\Requests\Concerns\ValidatesMoroccanPhone;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * Name, e-mail and phone only: role and club can never be changed here.
 */
class UpdateProfileRequest extends FormRequest
{
    use ValidatesMoroccanPhone;

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255', Rule::unique('users', 'email')->ignore($this->user())],
            'phone' => [
                Rule::requiredIf(fn (): bool => $this->user()->isCoach()),
                'nullable',
                'string',
                'regex:'.self::PHONE_PATTERN,
            ],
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
            'email.unique' => 'Un autre compte utilise déjà cette adresse e-mail.',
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
            'name' => 'nom complet',
            'email' => 'adresse e-mail',
            'phone' => 'téléphone',
        ];
    }

    /**
     * Prepare the data for validation.
     */
    protected function prepareForValidation(): void
    {
        $this->normalizePhone();

        foreach (['name', 'email'] as $field) {
            if (is_string($this->input($field))) {
                $this->merge([$field => trim($this->input($field))]);
            }
        }
    }
}

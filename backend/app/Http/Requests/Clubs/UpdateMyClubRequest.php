<?php

namespace App\Http\Requests\Clubs;

use App\Http\Requests\Concerns\ValidatesMoroccanPhone;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

/**
 * A coach may only change the phone number of their club (name and city are set by
 * the super admin and ignored here).
 */
class UpdateMyClubRequest extends FormRequest
{
    use ValidatesMoroccanPhone;

    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        $club = $this->user()->club;

        return $club !== null && $this->user()->can('updateContact', $club);
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'phone' => ['present', 'nullable', 'string', 'regex:'.self::PHONE_PATTERN],
        ];
    }

    /**
     * Get custom messages for validator errors.
     *
     * @return array<string, string>
     */
    public function messages(): array
    {
        return ['phone.regex' => $this->phoneMessage()];
    }

    /**
     * Get custom attributes for validator errors.
     *
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return ['phone' => 'téléphone'];
    }

    /**
     * Prepare the data for validation.
     */
    protected function prepareForValidation(): void
    {
        $this->normalizePhone();
    }
}

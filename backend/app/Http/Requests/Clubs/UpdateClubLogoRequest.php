<?php

namespace App\Http\Requests\Clubs;

use App\Http\Requests\Concerns\ValidatesImageUpload;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

/**
 * Club logo upload (super admin for any club, a coach for their own club: the
 * controllers authorize the club).
 */
class UpdateClubLogoRequest extends FormRequest
{
    use ValidatesImageUpload;

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'logo' => ['required', ...$this->imageRules()],
        ];
    }

    /**
     * Get custom messages for validator errors.
     *
     * @return array<string, string>
     */
    public function messages(): array
    {
        return $this->imageMessages('logo', 'le logo');
    }

    /**
     * Get custom attributes for validator errors.
     *
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return ['logo' => 'logo'];
    }
}

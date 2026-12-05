<?php

namespace App\Http\Requests\Fighters;

use App\Http\Requests\Concerns\ValidatesImageUpload;
use App\Models\Fighter;
use Illuminate\Auth\Access\Response;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;

class UpdateFighterPhotoRequest extends FormRequest
{
    use ValidatesImageUpload;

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
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'photo' => ['required', ...$this->imageRules()],
        ];
    }

    /**
     * Get custom messages for validator errors.
     *
     * @return array<string, string>
     */
    public function messages(): array
    {
        return $this->imageMessages('photo', 'la photo');
    }

    /**
     * Get custom attributes for validator errors.
     *
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return ['photo' => 'photo'];
    }
}

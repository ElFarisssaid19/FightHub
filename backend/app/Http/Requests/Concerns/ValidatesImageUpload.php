<?php

namespace App\Http\Requests\Concerns;

/**
 * Fighter photos and club logos: JPG, PNG or WebP, 3 MB at most, from 100 to 8000 px
 * per side (the stored copy is converted to WebP by App\Support\ImageStorage).
 */
trait ValidatesImageUpload
{
    /**
     * Maximum upload size, in kilobytes.
     */
    protected const int IMAGE_MAX_KILOBYTES = 3072;

    /**
     * Rules of an image upload field.
     *
     * @return list<string>
     */
    protected function imageRules(): array
    {
        return [
            'image',
            'mimes:jpg,jpeg,png,webp',
            'max:'.self::IMAGE_MAX_KILOBYTES,
            'dimensions:min_width=100,min_height=100,max_width=8000,max_height=8000',
        ];
    }

    /**
     * French messages of an image upload field.
     *
     * @return array<string, string>
     */
    protected function imageMessages(string $field, string $label): array
    {
        return [
            "{$field}.required" => "Choisissez {$label}.",
            "{$field}.uploaded" => "{$this->capitalized($label)} n’a pas pu être envoyée (3 Mo au maximum).",
            "{$field}.image" => "{$this->capitalized($label)} doit être une image JPG, PNG ou WebP.",
            "{$field}.mimes" => "{$this->capitalized($label)} doit être une image JPG, PNG ou WebP.",
            "{$field}.max" => "{$this->capitalized($label)} ne doit pas dépasser 3 Mo.",
            "{$field}.dimensions" => "{$this->capitalized($label)} doit mesurer entre 100 et 8000 pixels de côté.",
        ];
    }

    private function capitalized(string $label): string
    {
        return mb_strtoupper(mb_substr($label, 0, 1)).mb_substr($label, 1);
    }
}

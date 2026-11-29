<?php

namespace App\Http\Requests\Concerns;

/**
 * Moroccan phone numbers: spaces, dots, dashes and parentheses are stripped and
 * +212 / 00212 become 0 before validation, so "+212 6 12 34 56 78" is stored as
 * "0612345678".
 */
trait ValidatesMoroccanPhone
{
    /**
     * Pattern of a normalized Moroccan mobile or landline number.
     */
    protected const string PHONE_PATTERN = '/^0[5-7]\d{8}$/';

    /**
     * Normalize the phone input, if present.
     */
    protected function normalizePhone(): void
    {
        if (! is_string($this->input('phone'))) {
            return;
        }

        $phone = preg_replace('/[\s.\-()]/', '', $this->input('phone'));
        $phone = preg_replace('/^(?:\+|00)212/', '0', (string) $phone);

        $this->merge(['phone' => $phone === '' ? null : $phone]);
    }

    /**
     * Error message of an invalid phone number.
     */
    protected function phoneMessage(): string
    {
        return 'Le numéro de téléphone doit être un numéro marocain valide (exemple : 06 12 34 56 78).';
    }
}

<?php

namespace Tests;

use Illuminate\Foundation\Testing\TestCase as BaseTestCase;

abstract class TestCase extends BaseTestCase
{
    /**
     * The SPA origin (Vite dev server), a Sanctum stateful domain.
     */
    public const string SPA_ORIGIN = 'http://localhost:5180';

    /**
     * Send the next requests as the SPA does, so Sanctum starts the session
     * (cookie authentication, session regeneration, logout).
     */
    protected function fromSpa(): static
    {
        return $this->withHeaders([
            'Origin' => self::SPA_ORIGIN,
            'Referer' => self::SPA_ORIGIN.'/',
        ]);
    }
}

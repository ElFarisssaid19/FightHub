<?php

use Tests\TestCase;

/*
|--------------------------------------------------------------------------
| Test Case
|--------------------------------------------------------------------------
|
| Feature tests run against the Laravel application, using an in-memory
| SQLite database (see phpunit.xml). Tests that need tables should opt in
| with `uses(Illuminate\Foundation\Testing\RefreshDatabase::class);`
| at the top of their file, or it can be enabled here for the whole
| Feature suite once the first models exist.
|
*/

pest()->extend(TestCase::class)->in('Feature');

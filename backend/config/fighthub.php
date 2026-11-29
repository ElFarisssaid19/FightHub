<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Super admin
    |--------------------------------------------------------------------------
    |
    | Account created (idempotently) by `php artisan db:seed`. In production the
    | seeder refuses an empty password or the "password" placeholder.
    |
    */

    /*
    |--------------------------------------------------------------------------
    | Single page application URL
    |--------------------------------------------------------------------------
    |
    | Base URL of the React SPA, used to build links sent to users (invite code
    | registration links, password reset links). FRONTEND_URL may list several
    | origins separated by commas (CORS): the first one is the public SPA URL.
    |
    */

    'spa_url' => rtrim(trim(explode(',', (string) env('FRONTEND_URL', 'http://localhost:5180'))[0]), '/'),

    'super_admin' => [
        'name' => env('SUPER_ADMIN_NAME', 'Super Admin'),
        'email' => env('SUPER_ADMIN_EMAIL'),
        'password' => env('SUPER_ADMIN_PASSWORD'),
    ],

    /*
    |--------------------------------------------------------------------------
    | Category presets
    |--------------------------------------------------------------------------
    |
    | DEFAULTS ONLY, NOT OFFICIAL FEDERATION RULES. They are loosely based on common
    | amateur kickboxing categories and must be checked against the regulations of
    | each event. Edit freely: App\Support\CategoryPresets turns a preset into
    | category rows ("Cadets Masculin -57 kg"...).
    |
    | - age_min / age_max: inclusive, age on the tournament's start date.
    | - weights: upper limits in kg, in increasing order, per sex. Each limit becomes
    |   a "-X kg" category whose lower bound (exclusive) is the previous limit; the
    |   first one has no lower bound. When `open_class` is true, a final "+X kg"
    |   category (no upper bound) is added after the last limit.
    |
    */

    'category_presets' => [

        'default' => 'kickboxing_amateur',

        'presets' => [

            'kickboxing_amateur' => [
                'label' => 'Kickboxing amateur (valeurs par défaut)',
                'open_class' => true,
                'age_groups' => [
                    'benjamins' => [
                        'label' => 'Benjamins',
                        'age_min' => 10,
                        'age_max' => 11,
                        'weights' => [
                            'male' => [28, 32, 37, 42, 47, 52],
                            'female' => [28, 32, 37, 42, 47],
                        ],
                    ],
                    'minimes' => [
                        'label' => 'Minimes',
                        'age_min' => 12,
                        'age_max' => 13,
                        'weights' => [
                            'male' => [32, 37, 42, 47, 52, 57, 63],
                            'female' => [32, 37, 42, 47, 52, 57],
                        ],
                    ],
                    'cadets' => [
                        'label' => 'Cadets',
                        'age_min' => 14,
                        'age_max' => 15,
                        'weights' => [
                            'male' => [42, 47, 52, 57, 63, 69, 74],
                            'female' => [42, 46, 50, 55, 60, 65],
                        ],
                    ],
                    'juniors' => [
                        'label' => 'Juniors',
                        'age_min' => 16,
                        'age_max' => 17,
                        'weights' => [
                            'male' => [51, 54, 57, 60, 63.5, 67, 71, 75, 81, 86, 91],
                            'female' => [48, 52, 56, 60, 65, 70],
                        ],
                    ],
                    'seniors' => [
                        'label' => 'Seniors',
                        'age_min' => 18,
                        'age_max' => 40,
                        'weights' => [
                            'male' => [51, 54, 57, 60, 63.5, 67, 71, 75, 81, 86, 91],
                            'female' => [48, 52, 56, 60, 65, 70],
                        ],
                    ],
                    'veterans' => [
                        'label' => 'Vétérans',
                        'age_min' => 41,
                        'age_max' => 60,
                        'weights' => [
                            'male' => [60, 67, 75, 81, 91],
                            'female' => [56, 65],
                        ],
                    ],
                ],
            ],

        ],

    ],

];

<?php

use Illuminate\Support\Facades\Route;

// API-only application: the UI is served by the React app in frontend/.
Route::get('/', fn () => response()->json([
    'app' => config('app.name'),
    'health' => route('health'),
]));

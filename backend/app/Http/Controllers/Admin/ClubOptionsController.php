<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Club;
use Illuminate\Http\JsonResponse;

class ClubOptionsController extends Controller
{
    /**
     * Every club as a select option (id, name, city), alphabetical.
     */
    public function __invoke(): JsonResponse
    {
        return response()->json([
            'data' => Club::query()->orderBy('name')->get(['id', 'name', 'city']),
        ]);
    }
}

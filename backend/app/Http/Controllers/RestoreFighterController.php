<?php

namespace App\Http\Controllers;

use App\Http\Resources\FighterResource;
use App\Models\Fighter;
use Illuminate\Support\Facades\Gate;
use Symfony\Component\HttpFoundation\Response;

class RestoreFighterController extends Controller
{
    /**
     * Bring an archived fighter back to the active list.
     */
    public function __invoke(Fighter $fighter): FighterResource
    {
        Gate::authorize('restore', $fighter);

        abort_unless($fighter->trashed(), Response::HTTP_CONFLICT, 'Ce combattant n’est pas archivé.');

        $fighter->restore();

        return FighterResource::make($fighter->load(FighterController::CLUB_COLUMNS));
    }
}

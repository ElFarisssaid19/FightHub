<?php

namespace App\Http\Controllers;

use App\Http\Resources\FighterRegistrationResource;
use App\Models\Fighter;
use App\Models\Tournament;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Gate;

class FighterRegistrationController extends Controller
{
    /**
     * The tournaments the fighter is registered in, most recent tournament first.
     */
    public function __invoke(Fighter $fighter): AnonymousResourceCollection
    {
        Gate::authorize('view', $fighter);

        $registrations = $fighter->registrations()
            ->with(['tournament:id,name,city,starts_on,ends_on,status', 'category:id,name'])
            ->orderByDesc(Tournament::query()->select('starts_on')->whereColumn('tournaments.id', 'registrations.tournament_id'))
            ->orderByDesc('id')
            ->get();

        return FighterRegistrationResource::collection($registrations);
    }
}

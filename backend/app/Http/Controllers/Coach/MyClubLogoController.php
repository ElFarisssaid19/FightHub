<?php

namespace App\Http\Controllers\Coach;

use App\Http\Controllers\Admin\ClubController;
use App\Http\Controllers\Admin\ClubLogoController;
use App\Http\Controllers\Controller;
use App\Http\Requests\Clubs\UpdateClubLogoRequest;
use App\Http\Resources\ClubResource;
use App\Support\ImageStorage;
use Illuminate\Support\Facades\Gate;

class MyClubLogoController extends Controller
{
    /**
     * Replace the logo of the coach's club; the old file is deleted.
     */
    public function __invoke(UpdateClubLogoRequest $request, ImageStorage $images): ClubResource
    {
        $club = MyClubController::clubOf($request);
        Gate::authorize('updateContact', $club);

        ClubLogoController::replaceLogo($club, $request, $images);

        return ClubResource::make(ClubController::withDetails($club));
    }
}

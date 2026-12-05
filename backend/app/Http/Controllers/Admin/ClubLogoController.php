<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Clubs\UpdateClubLogoRequest;
use App\Http\Resources\ClubResource;
use App\Models\Club;
use App\Support\ImageStorage;
use Illuminate\Support\Facades\Gate;

class ClubLogoController extends Controller
{
    /**
     * Replace a club's logo (WebP 400x400); the old file is deleted.
     */
    public function __invoke(UpdateClubLogoRequest $request, Club $club, ImageStorage $images): ClubResource
    {
        Gate::authorize('updateContact', $club);

        self::replaceLogo($club, $request, $images);

        return ClubResource::make(ClubController::withDetails($club));
    }

    /**
     * Store the uploaded logo, then delete the previous one.
     */
    public static function replaceLogo(Club $club, UpdateClubLogoRequest $request, ImageStorage $images): void
    {
        $previousPath = $club->logo_path;
        $club->update(['logo_path' => $images->storeClubLogo($request->file('logo'))]);
        $images->delete($previousPath);
    }
}

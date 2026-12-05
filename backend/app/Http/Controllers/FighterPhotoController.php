<?php

namespace App\Http\Controllers;

use App\Http\Requests\Fighters\UpdateFighterPhotoRequest;
use App\Http\Resources\FighterResource;
use App\Models\Fighter;
use App\Support\ImageStorage;

class FighterPhotoController extends Controller
{
    /**
     * Replace the fighter's photo (WebP 600x600 + 160x160 thumbnail); the old files are deleted.
     */
    public function __invoke(UpdateFighterPhotoRequest $request, Fighter $fighter, ImageStorage $images): FighterResource
    {
        FighterController::ensureNotArchived($fighter);

        $previousPath = $fighter->photo_path;
        $fighter->update(['photo_path' => $images->storeFighterPhoto($request->file('photo'))]);
        $images->delete($previousPath);

        return FighterResource::make($fighter->load(FighterController::CLUB_COLUMNS));
    }
}

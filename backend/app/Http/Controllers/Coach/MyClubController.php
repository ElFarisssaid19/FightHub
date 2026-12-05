<?php

namespace App\Http\Controllers\Coach;

use App\Http\Controllers\Admin\ClubController;
use App\Http\Controllers\Controller;
use App\Http\Requests\Clubs\UpdateMyClubRequest;
use App\Http\Resources\ClubResource;
use App\Models\Club;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * The signed-in coach's club. Name and city stay super admin only.
 */
class MyClubController extends Controller
{
    /**
     * The club with its coaches and counts.
     */
    public function show(Request $request): ClubResource
    {
        return ClubResource::make(ClubController::withDetails(self::clubOf($request)));
    }

    /**
     * Change the club's phone number.
     */
    public function update(UpdateMyClubRequest $request): ClubResource
    {
        $club = self::clubOf($request);
        $club->update(['phone' => $request->validated('phone')]);

        return ClubResource::make(ClubController::withDetails($club));
    }

    /**
     * The club of the signed-in coach (404 for a coach without club).
     */
    public static function clubOf(Request $request): Club
    {
        $club = $request->user()->club;

        abort_if($club === null, Response::HTTP_NOT_FOUND, 'Aucun club n’est associé à votre compte.');

        return $club;
    }
}

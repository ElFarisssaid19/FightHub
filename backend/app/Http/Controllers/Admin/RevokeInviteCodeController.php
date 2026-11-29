<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\InviteCodeResource;
use App\Models\InviteCode;
use Illuminate\Support\Facades\Gate;
use Symfony\Component\HttpFoundation\Response;

class RevokeInviteCodeController extends Controller
{
    /**
     * Revoke a code that is still usable (used, expired or revoked codes are refused).
     */
    public function __invoke(InviteCode $inviteCode): InviteCodeResource
    {
        Gate::authorize('revoke', $inviteCode);

        abort_unless(
            $inviteCode->isUsable(),
            Response::HTTP_CONFLICT,
            'Seul un code encore disponible peut être révoqué.',
        );

        $inviteCode->revoke();

        return InviteCodeResource::make($inviteCode->load(['club:id,name,city', 'creator:id,name', 'usedBy:id,name,email']));
    }
}

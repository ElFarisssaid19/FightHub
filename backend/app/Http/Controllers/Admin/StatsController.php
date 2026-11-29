<?php

namespace App\Http\Controllers\Admin;

use App\Enums\TournamentStatus;
use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Models\Club;
use App\Models\Fighter;
use App\Models\InviteCode;
use App\Models\Tournament;
use App\Models\User;
use Illuminate\Http\JsonResponse;

class StatsController extends Controller
{
    /**
     * Figures for the super admin dashboard.
     */
    public function __invoke(): JsonResponse
    {
        $tournamentCounts = Tournament::query()
            ->toBase()
            ->selectRaw('status, count(*) as aggregate')
            ->groupBy('status')
            ->pluck('aggregate', 'status');

        return response()->json([
            'data' => [
                'clubs' => Club::query()->count(),
                'coaches' => User::query()->where('role', UserRole::Coach)->count(),
                'fighters' => Fighter::query()->count(),
                'usable_invite_codes' => InviteCode::query()->usable()->count(),
                'tournaments' => [
                    'total' => (int) $tournamentCounts->sum(),
                    'by_status' => array_map(fn (TournamentStatus $status): array => [
                        'status' => $status->value,
                        'label' => $status->label(),
                        'count' => (int) ($tournamentCounts[$status->value] ?? 0),
                    ], TournamentStatus::cases()),
                ],
            ],
        ]);
    }
}

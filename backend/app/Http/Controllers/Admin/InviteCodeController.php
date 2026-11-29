<?php

namespace App\Http\Controllers\Admin;

use App\Enums\InviteCodeStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\IndexInviteCodesRequest;
use App\Http\Requests\Admin\StoreInviteCodesRequest;
use App\Http\Resources\InviteCodeResource;
use App\Models\Club;
use App\Models\InviteCode;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Symfony\Component\HttpFoundation\Response;

class InviteCodeController extends Controller
{
    /**
     * Paginated invite codes, newest first, filtered by status, club and search
     * (code, club name or name of the coach who used it).
     */
    public function index(IndexInviteCodesRequest $request): AnonymousResourceCollection
    {
        Gate::authorize('viewAny', InviteCode::class);

        $status = $request->enum('status', InviteCodeStatus::class);
        $search = trim((string) $request->validated('search'));

        $codes = InviteCode::query()
            ->with(['club:id,name,city', 'creator:id,name', 'usedBy:id,name,email'])
            ->when($status, fn (Builder $query) => $query->withStatus($status))
            ->when($request->validated('club_id'), fn (Builder $query, int|string $clubId) => $query->where('club_id', $clubId))
            ->when($search !== '', function (Builder $query) use ($search): void {
                $like = '%'.str_replace(['\\', '%', '_'], ['\\\\', '\\%', '\\_'], $search).'%';

                $query->where(fn (Builder $query) => $query
                    ->where('code', 'like', $like)
                    ->orWhereHas('club', fn (Builder $club) => $club->where('name', 'like', $like))
                    ->orWhereHas('usedBy', fn (Builder $coach) => $coach->where('name', 'like', $like)));
            })
            ->latest()
            ->latest('id')
            ->paginate($request->integer('per_page', 15))
            ->withQueryString();

        return InviteCodeResource::collection($codes);
    }

    /**
     * Generate 1 to 20 codes for an existing club or for a club created on the fly.
     * A date-only expiry means "valid until the end of that day" (Casablanca time).
     */
    public function store(StoreInviteCodesRequest $request): JsonResponse
    {
        $expiresAt = $request->validated('expires_at')
            ? Carbon::createFromFormat('Y-m-d', $request->validated('expires_at'))->endOfDay()
            : null;

        $codes = DB::transaction(function () use ($request, $expiresAt): Collection {
            $club = $request->validated('club_id')
                ? Club::query()->findOrFail($request->validated('club_id'))
                : Club::query()->create([
                    'name' => $request->validated('new_club.name'),
                    'city' => $request->validated('new_club.city'),
                    'slug' => Club::uniqueSlug($request->validated('new_club.name')),
                ]);

            return collect(range(1, $request->integer('quantity')))->map(fn (): InviteCode => InviteCode::query()->create([
                'code' => InviteCode::generateCode(),
                'club_id' => $club->id,
                'created_by' => $request->user()->id,
                'expires_at' => $expiresAt,
            ]));
        });

        $codes->each->load(['club:id,name,city', 'creator:id,name', 'usedBy:id,name,email']);

        return InviteCodeResource::collection($codes)
            ->response()
            ->setStatusCode(Response::HTTP_CREATED);
    }
}

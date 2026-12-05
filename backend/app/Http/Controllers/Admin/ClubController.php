<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\IndexClubsRequest;
use App\Http\Requests\Clubs\StoreClubRequest;
use App\Http\Requests\Clubs\UpdateClubRequest;
use App\Http\Resources\ClubResource;
use App\Models\Club;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Gate;
use Symfony\Component\HttpFoundation\Response;

class ClubController extends Controller
{
    /**
     * Paginated clubs by name, with their counts, filtered by search (name or city) and
     * city. `cities` lists every city that has a club (for the city filter).
     */
    public function index(IndexClubsRequest $request): AnonymousResourceCollection
    {
        Gate::authorize('viewAny', Club::class);

        $search = trim((string) $request->validated('search'));

        $clubs = Club::query()
            ->withCount(self::counts())
            ->when($search !== '', function (Builder $query) use ($search): void {
                $like = '%'.str_replace(['\\', '%', '_'], ['\\\\', '\\%', '\\_'], $search).'%';

                $query->where(fn (Builder $query) => $query->where('name', 'like', $like)->orWhere('city', 'like', $like));
            })
            ->when($request->validated('city'), fn (Builder $query, string $city) => $query->where('city', $city))
            ->orderBy('name')
            ->orderBy('id')
            ->paginate($request->integer('per_page', 12))
            ->withQueryString();

        return ClubResource::collection($clubs)->additional([
            'cities' => Club::query()->distinct()->orderBy('city')->pluck('city'),
        ]);
    }

    /**
     * A club with its coaches and counts.
     */
    public function show(Club $club): ClubResource
    {
        Gate::authorize('view', $club);

        return ClubResource::make(self::withDetails($club));
    }

    /**
     * Create a club.
     */
    public function store(StoreClubRequest $request): JsonResponse
    {
        $club = Club::query()->create([
            ...$request->validated(),
            'slug' => Club::uniqueSlug($request->validated('name')),
        ]);

        return ClubResource::make(self::withDetails($club))
            ->response()
            ->setStatusCode(Response::HTTP_CREATED);
    }

    /**
     * Update the name, city and phone of a club (the slug follows the name).
     */
    public function update(UpdateClubRequest $request, Club $club): ClubResource
    {
        $club->fill($request->validated());

        if ($club->isDirty('name')) {
            $club->slug = Club::uniqueSlug($club->name, $club->id);
        }

        $club->save();

        return ClubResource::make(self::withDetails($club));
    }

    /**
     * Delete a club that has no coach, fighter (archived included) or registration left.
     * Its invite codes and its logo are deleted with it.
     */
    public function destroy(Club $club): Response
    {
        Gate::authorize('delete', $club);

        abort_if(
            $club->hasMembers(),
            Response::HTTP_CONFLICT,
            'Impossible de supprimer ce club : il a encore des coachs ou des combattants (archivés compris).',
        );

        $club->delete();

        return response()->noContent();
    }

    /**
     * Counts shown with every club.
     *
     * @return array<int|string, mixed>
     */
    public static function counts(): array
    {
        return [
            'coaches',
            'coaches as active_coaches_count' => fn (Builder $query) => $query->whereNull('deactivated_at'),
            'fighters',
            'fighters as archived_fighters_count' => fn (Builder $query) => $query->onlyTrashed(),
            'inviteCodes as usable_invite_codes_count' => fn (Builder $query) => $query->usable(),
        ];
    }

    /**
     * The club with its coaches (by name) and its counts.
     */
    public static function withDetails(Club $club): Club
    {
        return $club
            ->load(['coaches' => fn ($query) => $query->orderBy('name')])
            ->loadCount(self::counts());
    }
}

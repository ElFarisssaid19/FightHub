<?php

namespace App\Http\Controllers;

use App\Http\Requests\Fighters\IndexFightersRequest;
use App\Http\Requests\Fighters\StoreFighterRequest;
use App\Http\Requests\Fighters\UpdateFighterRequest;
use App\Http\Resources\FighterResource;
use App\Models\Fighter;
use App\Models\User;
use App\Support\ImageStorage;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Gate;
use Symfony\Component\HttpFoundation\Response;
use Throwable;

/**
 * Fighter profiles, scoped by role (FighterPolicy): the super admin sees every club,
 * a coach only their own club. "Deleting" a fighter archives it (soft delete).
 */
class FighterController extends Controller
{
    /**
     * Columns of the clubs loaded with the fighters.
     */
    public const string CLUB_COLUMNS = 'club:id,name,city,logo_path';

    /**
     * Paginated fighters: search, sex, level, age and weight ranges, club (super admin
     * only), archived ones (only / without), sort.
     */
    public function index(IndexFightersRequest $request): AnonymousResourceCollection
    {
        /** @var User $user */
        $user = $request->user();
        $sort = $request->validated('sort') ?? 'name';
        $direction = $request->validated('direction');

        $fighters = Fighter::query()
            ->with(self::CLUB_COLUMNS)
            ->when($user->isCoach(), fn (Builder $query) => $query->forClub($user->club_id))
            ->when(
                $user->isSuperAdmin() && $request->validated('club_id'),
                fn (Builder $query) => $query->forClub((int) $request->validated('club_id')),
            )
            ->when($request->validated('archived') === 'only', fn (Builder $query) => $query->onlyTrashed())
            ->search($request->validated('search'))
            ->when($request->validated('sex'), fn (Builder $query, string $sex) => $query->where('sex', $sex))
            ->when($request->validated('level'), fn (Builder $query, string $level) => $query->where('level', $level))
            ->agedBetween(
                $request->validated('age_min') === null ? null : (int) $request->validated('age_min'),
                $request->validated('age_max') === null ? null : (int) $request->validated('age_max'),
            )
            ->when($request->validated('weight_min') !== null, fn (Builder $query) => $query->where('weight_kg', '>=', $request->validated('weight_min')))
            ->when($request->validated('weight_max') !== null, fn (Builder $query) => $query->where('weight_kg', '<=', $request->validated('weight_max')))
            ->tap(fn (Builder $query) => $this->applySort($query, $sort, $direction))
            ->orderBy('id')
            ->paginate($request->integer('per_page', 12))
            ->withQueryString();

        return FighterResource::collection($fighters);
    }

    /**
     * One fighter (archived ones included).
     */
    public function show(Fighter $fighter): FighterResource
    {
        Gate::authorize('view', $fighter);

        return FighterResource::make($fighter->load(self::CLUB_COLUMNS));
    }

    /**
     * Create a fighter, with an optional photo in the same multipart request.
     */
    public function store(StoreFighterRequest $request, ImageStorage $images): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $attributes = $this->attributes($request->safe()->except('photo'));
        $attributes['club_id'] = $user->isSuperAdmin() ? (int) $request->validated('club_id') : $user->club_id;
        $attributes['photo_path'] = $request->hasFile('photo') ? $images->storeFighterPhoto($request->file('photo')) : null;

        try {
            $fighter = Fighter::query()->create($attributes);
        } catch (Throwable $exception) {
            $images->delete($attributes['photo_path']);

            throw $exception;
        }

        return FighterResource::make($fighter->load(self::CLUB_COLUMNS))
            ->response()
            ->setStatusCode(Response::HTTP_CREATED);
    }

    /**
     * Update a fighter. Only the super admin may move it to another club.
     */
    public function update(UpdateFighterRequest $request, Fighter $fighter): FighterResource
    {
        $this->ensureNotArchived($fighter);

        $attributes = $this->attributes($request->safe()->except(['photo', 'club_id']));

        if ($request->user()->isSuperAdmin() && $request->validated('club_id')) {
            $attributes['club_id'] = (int) $request->validated('club_id');
        }

        $fighter->update($attributes);

        return FighterResource::make($fighter->load(self::CLUB_COLUMNS));
    }

    /**
     * Archive a fighter, unless it is registered in a tournament that is not completed.
     */
    public function destroy(Fighter $fighter): FighterResource
    {
        Gate::authorize('delete', $fighter);

        abort_if($fighter->trashed(), Response::HTTP_CONFLICT, 'Ce combattant est déjà archivé.');

        $registration = $fighter->pendingTournamentRegistration();

        abort_if($registration !== null, Response::HTTP_CONFLICT, sprintf(
            'Impossible d’archiver ce combattant : il est inscrit au tournoi « %s », qui n’est pas terminé.',
            $registration?->tournament->name,
        ));

        $fighter->delete();

        return FighterResource::make($fighter->load(self::CLUB_COLUMNS));
    }

    /**
     * Refuse to edit an archived fighter (restore it first).
     */
    public static function ensureNotArchived(Fighter $fighter): void
    {
        abort_if(
            $fighter->trashed(),
            Response::HTTP_CONFLICT,
            'Ce combattant est archivé : restaurez sa fiche avant de la modifier.',
        );
    }

    /**
     * Validated fields as model attributes (an empty record counts as 0).
     *
     * @param  array<string, mixed>  $validated
     * @return array<string, mixed>
     */
    private function attributes(array $validated): array
    {
        foreach (['wins', 'losses', 'draws'] as $field) {
            if (array_key_exists($field, $validated)) {
                $validated[$field] = (int) ($validated[$field] ?? 0);
            }
        }

        return $validated;
    }

    /**
     * Order the list. Defaults: name A to Z, youngest first, lightest first, best
     * record first, newest first.
     */
    private function applySort(Builder $query, string $sort, ?string $direction): void
    {
        $descending = $direction === 'desc';

        match ($sort) {
            'age' => $query->orderBy('birth_date', $descending ? 'asc' : 'desc'),
            'weight' => $query->orderBy('weight_kg', $descending ? 'desc' : 'asc'),
            'record' => $query
                ->orderBy('wins', $direction === 'asc' ? 'asc' : 'desc')
                ->orderBy('losses', $direction === 'asc' ? 'desc' : 'asc'),
            'newest' => $query->orderBy('created_at', $direction === 'asc' ? 'asc' : 'desc'),
            default => $query
                ->orderBy('last_name', $descending ? 'desc' : 'asc')
                ->orderBy('first_name', $descending ? 'desc' : 'asc'),
        };
    }
}

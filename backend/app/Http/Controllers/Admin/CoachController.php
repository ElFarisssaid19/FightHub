<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\IndexCoachesRequest;
use App\Http\Resources\UserResource;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class CoachController extends Controller
{
    /**
     * Paginated coaches by name, filtered by search (name or e-mail), club and status
     * (active or deactivated).
     */
    public function index(IndexCoachesRequest $request): AnonymousResourceCollection
    {
        $search = trim((string) $request->validated('search'));

        $coaches = User::query()
            ->coaches()
            ->with('club:id,name,slug,city')
            ->when($search !== '', function (Builder $query) use ($search): void {
                $like = '%'.str_replace(['\\', '%', '_'], ['\\\\', '\\%', '\\_'], $search).'%';

                $query->where(fn (Builder $query) => $query->where('name', 'like', $like)->orWhere('email', 'like', $like));
            })
            ->when($request->validated('club_id'), fn (Builder $query, int|string $clubId) => $query->where('club_id', $clubId))
            ->when($request->validated('status') === 'active', fn (Builder $query) => $query->whereNull('deactivated_at'))
            ->when($request->validated('status') === 'deactivated', fn (Builder $query) => $query->whereNotNull('deactivated_at'))
            ->orderBy('name')
            ->orderBy('id')
            ->paginate($request->integer('per_page', 15))
            ->withQueryString();

        return UserResource::collection($coaches);
    }
}

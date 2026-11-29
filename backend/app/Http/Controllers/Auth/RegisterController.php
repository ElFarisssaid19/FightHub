<?php

namespace App\Http\Controllers\Auth;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\RegisterRequest;
use App\Http\Resources\UserResource;
use App\Models\InviteCode;
use App\Models\User;
use Illuminate\Auth\Events\Registered;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpFoundation\Response;

class RegisterController extends Controller
{
    /**
     * Create a coach account with an invite code, consume the code and sign the coach in.
     *
     * The code row is locked for the whole transaction and marked as used atomically,
     * so two sign-ups with the same code can never both succeed.
     */
    public function __invoke(RegisterRequest $request): JsonResponse
    {
        $user = DB::transaction(function () use ($request): User {
            $inviteCode = InviteCode::query()
                ->where('code', $request->validated('code'))
                ->lockForUpdate()
                ->first();

            if (! $inviteCode?->isUsable()) {
                throw ValidationException::withMessages(['code' => RegisterRequest::INVALID_CODE_MESSAGE]);
            }

            $user = new User($request->safe()->only(['name', 'email', 'phone', 'password']));
            $user->forceFill([
                'role' => UserRole::Coach,
                'club_id' => $inviteCode->club_id,
            ])->save();

            if (! $inviteCode->markAsUsed($user)) {
                throw ValidationException::withMessages(['code' => RegisterRequest::INVALID_CODE_MESSAGE]);
            }

            return $user;
        });

        event(new Registered($user));

        Auth::guard('web')->login($user);
        $request->session()->regenerate();

        return UserResource::make($user->load('club'))
            ->response()
            ->setStatusCode(Response::HTTP_CREATED);
    }
}

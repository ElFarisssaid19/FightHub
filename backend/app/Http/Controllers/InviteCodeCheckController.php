<?php

namespace App\Http\Controllers;

use App\Http\Requests\Auth\RegisterRequest;
use App\Models\InviteCode;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class InviteCodeCheckController extends Controller
{
    /**
     * Public check of an invite code before sign-up: the club's name and city when the
     * code is usable, one generic error otherwise (never says why a code is refused).
     */
    public function __invoke(Request $request): JsonResponse
    {
        $code = strtoupper(trim($request->string('code')->toString()));

        $inviteCode = preg_match(InviteCode::PATTERN, $code)
            ? InviteCode::query()->usable()->with('club:id,name,city')->where('code', $code)->first()
            : null;

        if ($inviteCode === null) {
            throw ValidationException::withMessages(['code' => RegisterRequest::INVALID_CODE_MESSAGE]);
        }

        return response()->json([
            'data' => [
                'code' => $inviteCode->code,
                'club' => [
                    'name' => $inviteCode->club->name,
                    'city' => $inviteCode->club->city,
                ],
            ],
        ]);
    }
}

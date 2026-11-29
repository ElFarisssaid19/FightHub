<?php

use App\Http\Requests\Auth\RegisterRequest;
use App\Models\Club;
use App\Models\InviteCode;

it('returns the club of a usable code', function () {
    $club = Club::factory()->create(['name' => 'Atlas Fight', 'city' => 'Marrakech']);
    InviteCode::factory()->create(['club_id' => $club->id, 'code' => 'FH-7KQ2-M9XT']);

    $this->getJson('/api/invite-codes/check?code=fh-7kq2-m9xt')
        ->assertOk()
        ->assertExactJson(['data' => [
            'code' => 'FH-7KQ2-M9XT',
            'club' => ['name' => 'Atlas Fight', 'city' => 'Marrakech'],
        ]]);
});

it('answers every refused code with the same generic error', function (Closure $makeCode) {
    $response = $this->getJson('/api/invite-codes/check?code='.urlencode($makeCode()));

    $response->assertUnprocessable()
        ->assertExactJson([
            'message' => RegisterRequest::INVALID_CODE_MESSAGE,
            'errors' => ['code' => [RegisterRequest::INVALID_CODE_MESSAGE]],
        ]);
})->with([
    'missing code' => [fn () => ''],
    'malformed code' => [fn () => 'ATLAS-2026'],
    'unknown code' => [fn () => 'FH-ZZZZ-ZZZZ'],
    'used code' => [fn () => InviteCode::factory()->used()->create()->code],
    'expired code' => [fn () => InviteCode::factory()->expired()->create()->code],
    'revoked code' => [fn () => InviteCode::factory()->revoked()->create()->code],
]);

it('is rate limited per IP', function () {
    foreach (range(1, 20) as $attempt) {
        $this->getJson('/api/invite-codes/check?code=FH-ZZZZ-ZZZZ')->assertUnprocessable();
    }

    $this->getJson('/api/invite-codes/check?code=FH-ZZZZ-ZZZZ')->assertTooManyRequests();
});

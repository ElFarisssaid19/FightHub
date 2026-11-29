<?php

use App\Models\Club;
use App\Models\Fighter;
use App\Models\InviteCode;
use App\Models\Tournament;
use App\Models\User;

it('counts clubs, coaches, fighters, usable codes and tournaments by status', function () {
    $admin = User::factory()->superAdmin()->create();
    $clubs = Club::factory()->count(2)->create();
    User::factory()->coach($clubs[0])->count(2)->create();
    User::factory()->coach($clubs[1])->create();
    Fighter::factory()->for($clubs[0])->count(3)->create();
    Fighter::factory()->for($clubs[1])->create()->delete();
    InviteCode::factory()->for($clubs[0])->count(2)->create(['created_by' => $admin->id]);
    InviteCode::factory()->for($clubs[0])->expired()->create(['created_by' => $admin->id]);
    Tournament::factory()->draft()->count(2)->create(['created_by' => $admin->id]);
    Tournament::factory()->registrationOpen()->create(['created_by' => $admin->id]);

    $response = $this->actingAs($admin)->getJson('/api/admin/stats')->assertOk();

    $response->assertJsonPath('data.clubs', 2)
        ->assertJsonPath('data.coaches', 3)
        ->assertJsonPath('data.fighters', 3)
        ->assertJsonPath('data.usable_invite_codes', 2)
        ->assertJsonPath('data.tournaments.total', 3);

    $byStatus = collect($response->json('data.tournaments.by_status'))->keyBy('status');
    expect($byStatus)->toHaveCount(7)
        ->and($byStatus['draft'])->toBe(['status' => 'draft', 'label' => 'Brouillon', 'count' => 2])
        ->and($byStatus['registration_open']['count'])->toBe(1)
        ->and($byStatus['completed']['count'])->toBe(0);
});

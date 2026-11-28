<?php

use Illuminate\Support\Facades\DB;

it('reports the API and the database as healthy', function () {
    $this->getJson('/api/health')
        ->assertOk()
        ->assertExactJsonStructure(['status', 'app', 'time', 'database'])
        ->assertJson([
            'status' => 'ok',
            'app' => config('app.name'),
            'database' => 'ok',
        ]);
});

it('returns the current time in the application timezone', function () {
    $this->travelTo(now()->setDate(2026, 7, 1)->setTime(12, 0));

    $time = $this->getJson('/api/health')->json('time');

    expect(config('app.timezone'))->toBe('Africa/Casablanca')
        ->and($time)->toBe(now()->toIso8601String());
});

it('reports a degraded status when the database is unreachable', function () {
    config(['database.connections.sqlite.database' => '/nonexistent/fighthub.sqlite']);
    DB::purge('sqlite');

    $this->getJson('/api/health')
        ->assertServiceUnavailable()
        ->assertJson([
            'status' => 'degraded',
            'database' => 'error',
        ]);
});

it('exposes the health route at the API root', function () {
    $this->get('/')
        ->assertOk()
        ->assertJson(['app' => config('app.name')]);
});

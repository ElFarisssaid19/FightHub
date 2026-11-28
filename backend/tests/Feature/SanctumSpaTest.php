<?php

$frontendOrigin = 'http://localhost:5180';

it('issues the CSRF cookie to the frontend origin with credentials allowed', function () use ($frontendOrigin) {
    $this->withHeaders(['Origin' => $frontendOrigin, 'Referer' => $frontendOrigin.'/'])
        ->get('/sanctum/csrf-cookie')
        ->assertNoContent()
        ->assertHeader('Access-Control-Allow-Origin', $frontendOrigin)
        ->assertHeader('Access-Control-Allow-Credentials', 'true')
        ->assertCookie('XSRF-TOKEN', null, false);
});

it('answers CORS preflight requests from the frontend origin', function () use ($frontendOrigin) {
    $this->withHeaders([
        'Origin' => $frontendOrigin,
        'Access-Control-Request-Method' => 'POST',
        'Access-Control-Request-Headers' => 'X-XSRF-TOKEN, Content-Type',
    ])->options('/api/health')
        ->assertNoContent()
        ->assertHeader('Access-Control-Allow-Origin', $frontendOrigin)
        ->assertHeader('Access-Control-Allow-Credentials', 'true');
});

it('never echoes back an unknown origin', function () use ($frontendOrigin) {
    $response = $this->withHeaders(['Origin' => 'http://evil.test'])->get('/api/health');

    expect($response->headers->get('Access-Control-Allow-Origin'))
        ->not->toBe('http://evil.test')
        ->toBeIn([null, $frontendOrigin]);
});

it('treats the Vite dev server as a stateful domain', function () {
    expect(config('sanctum.stateful'))->toContain('localhost:5180');
});

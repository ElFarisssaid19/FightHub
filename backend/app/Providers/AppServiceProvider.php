<?php

namespace App\Providers;

use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password;
use Symfony\Component\HttpFoundation\Response;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        Password::defaults(fn (): Password => Password::min(8)->letters()->numbers());

        $this->configureRateLimiting();
    }

    /**
     * Rate limiters of the public authentication endpoints.
     */
    private function configureRateLimiting(): void
    {
        RateLimiter::for('login', fn (Request $request): Limit => Limit::perMinute(5)
            ->by('login:'.$this->emailAndIp($request))
            ->response(fn (Request $request, array $headers) => response()->json([
                'message' => __('auth.throttle', ['seconds' => $headers['Retry-After'] ?? 60]),
            ], Response::HTTP_TOO_MANY_REQUESTS, $headers)));

        RateLimiter::for('register', fn (Request $request): Limit => Limit::perMinute(10)->by('register:'.$request->ip()));

        RateLimiter::for('invite-code-check', fn (Request $request): Limit => Limit::perMinute(20)->by('invite-code-check:'.$request->ip()));

        RateLimiter::for('password-reset', fn (Request $request): array => [
            Limit::perMinute(5)->by('password-reset:'.$this->emailAndIp($request)),
            Limit::perMinute(20)->by('password-reset-ip:'.$request->ip()),
        ]);
    }

    /**
     * Limiter key made of the submitted e-mail and the client IP.
     */
    private function emailAndIp(Request $request): string
    {
        return Str::transliterate(Str::lower($request->string('email')->trim()->toString()).'|'.$request->ip());
    }
}

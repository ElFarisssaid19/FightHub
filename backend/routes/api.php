<?php

use App\Http\Controllers\Admin\ClubOptionsController;
use App\Http\Controllers\Admin\InviteCodeController;
use App\Http\Controllers\Admin\RevokeInviteCodeController;
use App\Http\Controllers\Admin\StatsController;
use App\Http\Controllers\Auth\CurrentUserController;
use App\Http\Controllers\Auth\ForgotPasswordController;
use App\Http\Controllers\Auth\LoginController;
use App\Http\Controllers\Auth\LogoutController;
use App\Http\Controllers\Auth\RegisterController;
use App\Http\Controllers\Auth\ResetPasswordController;
use App\Http\Controllers\HealthController;
use App\Http\Controllers\InviteCodeCheckController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\ProfilePasswordController;
use Illuminate\Support\Facades\Route;

Route::get('/health', HealthController::class)->name('health');

/*
| Authentication (Sanctum SPA, session cookie). See docs/api.md.
*/
Route::prefix('auth')->name('auth.')->group(function () {
    Route::post('/login', LoginController::class)->middleware('throttle:login')->name('login');
    Route::post('/register', RegisterController::class)->middleware('throttle:register')->name('register');
    Route::post('/forgot-password', ForgotPasswordController::class)->middleware('throttle:password-reset')->name('forgot-password');
    Route::post('/reset-password', ResetPasswordController::class)->middleware('throttle:password-reset')->name('reset-password');

    Route::middleware('auth:sanctum')->group(function () {
        Route::post('/logout', LogoutController::class)->name('logout');
        Route::get('/me', CurrentUserController::class)->name('me');
    });
});

Route::get('/invite-codes/check', InviteCodeCheckController::class)
    ->middleware('throttle:invite-code-check')
    ->name('invite-codes.check');

Route::middleware('auth:sanctum')->group(function () {
    Route::put('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::put('/profile/password', [ProfilePasswordController::class, 'update'])->name('profile.password.update');

    Route::middleware('role:super_admin')->prefix('admin')->name('admin.')->group(function () {
        Route::get('/stats', StatsController::class)->name('stats');
        Route::get('/clubs/options', ClubOptionsController::class)->name('clubs.options');
        Route::get('/invite-codes', [InviteCodeController::class, 'index'])->name('invite-codes.index');
        Route::post('/invite-codes', [InviteCodeController::class, 'store'])->name('invite-codes.store');
        Route::post('/invite-codes/{inviteCode}/revoke', RevokeInviteCodeController::class)->name('invite-codes.revoke');
    });
});

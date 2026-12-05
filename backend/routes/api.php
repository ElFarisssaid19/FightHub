<?php

use App\Http\Controllers\Admin\ClubController;
use App\Http\Controllers\Admin\ClubLogoController;
use App\Http\Controllers\Admin\ClubOptionsController;
use App\Http\Controllers\Admin\CoachController;
use App\Http\Controllers\Admin\DeactivateCoachController;
use App\Http\Controllers\Admin\InviteCodeController;
use App\Http\Controllers\Admin\ReactivateCoachController;
use App\Http\Controllers\Admin\RevokeInviteCodeController;
use App\Http\Controllers\Admin\StatsController;
use App\Http\Controllers\Auth\CurrentUserController;
use App\Http\Controllers\Auth\ForgotPasswordController;
use App\Http\Controllers\Auth\LoginController;
use App\Http\Controllers\Auth\LogoutController;
use App\Http\Controllers\Auth\RegisterController;
use App\Http\Controllers\Auth\ResetPasswordController;
use App\Http\Controllers\Coach\MyClubController;
use App\Http\Controllers\Coach\MyClubLogoController;
use App\Http\Controllers\Coach\MyClubStatsController;
use App\Http\Controllers\FighterController;
use App\Http\Controllers\FighterPhotoController;
use App\Http\Controllers\FighterRegistrationController;
use App\Http\Controllers\HealthController;
use App\Http\Controllers\InviteCodeCheckController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\ProfilePasswordController;
use App\Http\Controllers\RestoreFighterController;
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

    Route::middleware(['auth:sanctum', 'active'])->group(function () {
        Route::post('/logout', LogoutController::class)->name('logout');
        Route::get('/me', CurrentUserController::class)->name('me');
    });
});

Route::get('/invite-codes/check', InviteCodeCheckController::class)
    ->middleware('throttle:invite-code-check')
    ->name('invite-codes.check');

Route::middleware(['auth:sanctum', 'active'])->group(function () {
    Route::put('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::put('/profile/password', [ProfilePasswordController::class, 'update'])->name('profile.password.update');

    /*
    | Fighters: both roles, scoped by FighterPolicy (a coach sees their own club only).
    | Archived fighters are reachable by id (profile, restore).
    */
    Route::get('/fighters', [FighterController::class, 'index'])->name('fighters.index');
    Route::post('/fighters', [FighterController::class, 'store'])->name('fighters.store');
    Route::get('/fighters/{fighter}', [FighterController::class, 'show'])->withTrashed()->name('fighters.show');
    Route::put('/fighters/{fighter}', [FighterController::class, 'update'])->withTrashed()->name('fighters.update');
    Route::delete('/fighters/{fighter}', [FighterController::class, 'destroy'])->withTrashed()->name('fighters.destroy');
    Route::post('/fighters/{fighter}/photo', FighterPhotoController::class)->withTrashed()->name('fighters.photo');
    Route::post('/fighters/{fighter}/restore', RestoreFighterController::class)->withTrashed()->name('fighters.restore');
    Route::get('/fighters/{fighter}/registrations', FighterRegistrationController::class)->withTrashed()->name('fighters.registrations');

    Route::middleware('role:coach')->prefix('my-club')->name('my-club.')->group(function () {
        Route::get('/', [MyClubController::class, 'show'])->name('show');
        Route::put('/', [MyClubController::class, 'update'])->name('update');
        Route::post('/logo', MyClubLogoController::class)->name('logo');
        Route::get('/stats', MyClubStatsController::class)->name('stats');
    });

    Route::middleware('role:super_admin')->prefix('admin')->name('admin.')->group(function () {
        Route::get('/stats', StatsController::class)->name('stats');
        Route::get('/clubs/options', ClubOptionsController::class)->name('clubs.options');
        Route::get('/clubs', [ClubController::class, 'index'])->name('clubs.index');
        Route::post('/clubs', [ClubController::class, 'store'])->name('clubs.store');
        Route::get('/clubs/{club}', [ClubController::class, 'show'])->name('clubs.show');
        Route::put('/clubs/{club}', [ClubController::class, 'update'])->name('clubs.update');
        Route::delete('/clubs/{club}', [ClubController::class, 'destroy'])->name('clubs.destroy');
        Route::post('/clubs/{club}/logo', ClubLogoController::class)->name('clubs.logo');
        Route::get('/coaches', [CoachController::class, 'index'])->name('coaches.index');
        Route::post('/coaches/{user}/deactivate', DeactivateCoachController::class)->name('coaches.deactivate');
        Route::post('/coaches/{user}/reactivate', ReactivateCoachController::class)->name('coaches.reactivate');
        Route::get('/invite-codes', [InviteCodeController::class, 'index'])->name('invite-codes.index');
        Route::post('/invite-codes', [InviteCodeController::class, 'store'])->name('invite-codes.store');
        Route::post('/invite-codes/{inviteCode}/revoke', RevokeInviteCodeController::class)->name('invite-codes.revoke');
    });
});

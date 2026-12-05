<?php

use App\Http\Middleware\EnsureAccountIsActive;
use App\Http\Middleware\EnsureUserHasRole;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\JsonResponse;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        // Sanctum SPA authentication: requests from the stateful domains
        // (the Vite dev server) authenticate with the session cookie.
        $middleware->statefulApi();

        // There is no "login" page on the API: unauthenticated requests get a
        // 401 JSON response instead of a redirect.
        $middleware->redirectGuestsTo(fn (): ?string => null);

        // Role check: ->middleware('role:super_admin'). Deactivated accounts are
        // signed out on their next request: ->middleware('active').
        $middleware->alias([
            'role' => EnsureUserHasRole::class,
            'active' => EnsureAccountIsActive::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        // API only: every error is rendered as JSON, never as an HTML page,
        // even when the client forgets the "Accept: application/json" header.
        $exceptions->shouldRenderJsonWhen(fn (): bool => true);

        // Hide framework internals (route paths, model class names) behind a
        // generic 404 message. Custom messages from abort(404, '...') are kept.
        $exceptions->render(function (NotFoundHttpException $exception): ?JsonResponse {
            $isFrameworkMessage = $exception->getMessage() === ''
                || $exception->getPrevious() instanceof ModelNotFoundException
                || str_starts_with($exception->getMessage(), 'The route ');

            return $isFrameworkMessage
                ? response()->json(['message' => __('Not Found')], Response::HTTP_NOT_FOUND)
                : null;
        });

        // Translate generic error messages ("Unauthenticated.", "Server Error", ...)
        // into the application locale and never return an empty message.
        $exceptions->respond(function (Response $response): Response {
            if (! $response instanceof JsonResponse || $response->getStatusCode() < 400) {
                return $response;
            }

            $data = $response->getData(true);
            $message = is_array($data) ? ($data['message'] ?? '') : '';

            if ($message === '') {
                $message = Response::$statusTexts[$response->getStatusCode()] ?? 'Error';
            }

            return $response->setData([...(array) $data, 'message' => __($message)]);
        });
    })->create();

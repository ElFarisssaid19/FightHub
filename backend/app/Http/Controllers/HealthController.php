<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Symfony\Component\HttpFoundation\Response;
use Throwable;

class HealthController extends Controller
{
    /**
     * Report the API status and whether the database is reachable.
     */
    public function __invoke(): JsonResponse
    {
        $databaseIsReachable = $this->databaseIsReachable();

        return response()->json([
            'status' => $databaseIsReachable ? 'ok' : 'degraded',
            'app' => config('app.name'),
            'time' => now()->toIso8601String(),
            'database' => $databaseIsReachable ? 'ok' : 'error',
        ], $databaseIsReachable ? Response::HTTP_OK : Response::HTTP_SERVICE_UNAVAILABLE);
    }

    /**
     * Run a real query against the default connection.
     */
    private function databaseIsReachable(): bool
    {
        try {
            return (int) DB::scalar('select 1') === 1;
        } catch (Throwable $exception) {
            Log::warning('Health check: database unreachable.', ['exception' => $exception->getMessage()]);

            return false;
        }
    }
}

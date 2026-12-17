<?php

use App\Http\Controllers\AiGeneratorController;
use App\Http\Controllers\AnalyticsController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\LinkedInAccountController;
use App\Http\Controllers\PostController;
use App\Http\Controllers\PublishController;
use App\Http\Controllers\ScheduleController;
use Illuminate\Support\Facades\Route;

// Public routes
Route::get('/health', function () {
    return response()->json([
        'status' => 'healthy',
        'app' => config('app.name'),
        'timestamp' => now()->toIso8601String(),
    ]);
});

Route::post('/login', [AuthController::class, 'login']);

// LinkedIn OAuth browser callback redirect route
Route::get('/linkedin/callback', [LinkedInAccountController::class, 'handleCallback']);

// Authenticated routes
Route::middleware('auth:sanctum')->group(function () {
    // Auth & User Profile
    Route::get('/user', [AuthController::class, 'user']);
    Route::post('/logout', [AuthController::class, 'logout']);

    // LinkedIn Accounts & OAuth
    Route::prefix('linkedin')->group(function () {
        Route::get('/accounts', [LinkedInAccountController::class, 'index']);
        Route::get('/auth-url', [LinkedInAccountController::class, 'getAuthUrl']);
        Route::post('/callback', [LinkedInAccountController::class, 'handleCallback']);
        Route::delete('/accounts/{id}', [LinkedInAccountController::class, 'disconnect']);
    });

    // Posts & Drafts Management
    Route::get('/posts', [PostController::class, 'index']);
    Route::post('/posts', [PostController::class, 'store']);
    Route::get('/posts/{id}', [PostController::class, 'show']);
    Route::put('/posts/{id}', [PostController::class, 'update']);
    Route::post('/posts/{id}/approve', [PostController::class, 'approve']);
    Route::delete('/posts/{id}', [PostController::class, 'destroy']);

    // Publishing
    Route::post('/posts/{id}/publish', [PublishController::class, 'publishNow']);

    // Scheduling
    Route::get('/schedules', [ScheduleController::class, 'index']);
    Route::post('/posts/{id}/schedule', [ScheduleController::class, 'schedule']);
    Route::post('/posts/{id}/cancel-schedule', [ScheduleController::class, 'cancel']);

    // AI Generator
    Route::post('/ai/generate', [AiGeneratorController::class, 'generate']);

    // Analytics, Metrics & Logs
    Route::get('/analytics/dashboard', [AnalyticsController::class, 'dashboard']);
    Route::get('/analytics/publishing-logs', [AnalyticsController::class, 'publishingLogs']);
    Route::get('/analytics/audit-logs', [AnalyticsController::class, 'auditLogs']);
});

<?php

namespace App\Http\Controllers;

use App\Models\AuditLog;
use App\Models\Post;
use App\Models\PostSchedule;
use App\Models\PublishLog;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AnalyticsController extends Controller
{
    public function dashboard(Request $request): JsonResponse
    {
        $userId = $request->user()->id;

        $totalPosts = Post::where('user_id', $userId)->count();
        $draftsCount = Post::where('user_id', $userId)->where('status', 'draft')->count();
        $approvedCount = Post::where('user_id', $userId)->where('status', 'approved')->count();
        $scheduledCount = Post::where('user_id', $userId)->where('status', 'scheduled')->count();
        $publishedCount = Post::where('user_id', $userId)->where('status', 'published')->count();
        $failedCount = Post::where('user_id', $userId)->where('status', 'failed')->count();

        $upcomingSchedules = PostSchedule::whereHas('post', function ($q) use ($userId) {
            $q->where('user_id', $userId);
        })
        ->where('status', 'pending')
        ->where('scheduled_at', '>=', Carbon::now())
        ->with(['post.linkedinAccount'])
        ->orderBy('scheduled_at', 'asc')
        ->take(5)
        ->get();

        $recentPosts = Post::where('user_id', $userId)
            ->with(['linkedinAccount', 'schedule'])
            ->orderBy('updated_at', 'desc')
            ->take(5)
            ->get();

        return response()->json([
            'stats' => [
                'total' => $totalPosts,
                'drafts' => $draftsCount,
                'approved' => $approvedCount,
                'scheduled' => $scheduledCount,
                'published' => $publishedCount,
                'failed' => $failedCount,
            ],
            'upcoming_schedules' => $upcomingSchedules,
            'recent_posts' => $recentPosts,
        ]);
    }

    public function publishingLogs(Request $request): JsonResponse
    {
        $userId = $request->user()->id;

        $logs = PublishLog::whereHas('post', function ($q) use ($userId) {
            $q->where('user_id', $userId);
        })
        ->with(['post', 'linkedinAccount'])
        ->orderBy('created_at', 'desc')
        ->paginate(25);

        return response()->json($logs);
    }

    public function auditLogs(Request $request): JsonResponse
    {
        $userId = $request->user()->id;

        $logs = AuditLog::where('user_id', $userId)
            ->orderBy('created_at', 'desc')
            ->paginate(50);

        return response()->json($logs);
    }
}

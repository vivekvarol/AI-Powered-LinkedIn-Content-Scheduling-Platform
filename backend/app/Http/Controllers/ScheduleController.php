<?php

namespace App\Http\Controllers;

use App\Models\AuditLog;
use App\Models\PostSchedule;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ScheduleController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $userId = $request->user()->id;

        $schedules = PostSchedule::whereHas('post', function ($q) use ($userId) {
            $q->where('user_id', $userId);
        })
        ->with(['post.linkedinAccount'])
        ->orderBy('scheduled_at', 'asc')
        ->get();

        return response()->json(['schedules' => $schedules]);
    }

    public function schedule(Request $request, int $postId): JsonResponse
    {
        $post = $request->user()->posts()->findOrFail($postId);

        $validated = $request->validate([
            'scheduled_at' => 'required|date|after:now',
            'timezone' => 'nullable|string',
        ]);

        $schedule = PostSchedule::updateOrCreate(
            ['post_id' => $post->id],
            [
                'scheduled_at' => Carbon::parse($validated['scheduled_at']),
                'timezone' => $validated['timezone'] ?? 'UTC',
                'status' => 'pending',
                'executed_at' => null,
                'error_message' => null,
            ]
        );

        $post->update(['status' => 'scheduled']);

        AuditLog::create([
            'user_id' => $request->user()->id,
            'action' => 'post.scheduled',
            'entity_type' => 'post_schedule',
            'entity_id' => $schedule->id,
            'details' => ['scheduled_at' => $schedule->scheduled_at, 'post_id' => $post->id],
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
        ]);

        return response()->json([
            'message' => 'Post scheduled successfully',
            'schedule' => $schedule,
            'post' => $post->fresh(['schedule', 'linkedinAccount']),
        ]);
    }

    public function cancel(Request $request, int $postId): JsonResponse
    {
        $post = $request->user()->posts()->findOrFail($postId);

        if ($post->schedule) {
            $post->schedule->update(['status' => 'cancelled']);
        }

        $post->update(['status' => 'approved']);

        AuditLog::create([
            'user_id' => $request->user()->id,
            'action' => 'post.schedule_cancelled',
            'entity_type' => 'post',
            'entity_id' => $post->id,
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
        ]);

        return response()->json([
            'message' => 'Schedule cancelled, post moved back to approved',
            'post' => $post->fresh(['schedule', 'linkedinAccount']),
        ]);
    }
}

<?php

namespace App\Http\Controllers;

use App\Models\AuditLog;
use App\Models\Post;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PostController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $status = $request->query('status');
        $query = $request->user()->posts()->with(['linkedinAccount', 'schedule', 'media', 'publishLogs']);

        if ($status && $status !== 'all') {
            $query->where('status', $status);
        }

        $posts = $query->orderBy('created_at', 'desc')->get();

        return response()->json(['posts' => $posts]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'linkedin_account_id' => 'nullable|exists:linkedin_accounts,id',
            'title' => 'nullable|string|max:255',
            'content' => 'required|string',
            'status' => 'nullable|in:draft,review,approved,scheduled,published',
            'visibility' => 'nullable|in:PUBLIC,CONNECTIONS',
        ]);

        $accountId = $validated['linkedin_account_id'] 
            ?? $request->user()->linkedinAccounts()->where('is_active', true)->latest()->first()?->id
            ?? $request->user()->linkedinAccounts()->first()?->id;

        $post = $request->user()->posts()->create([
            'linkedin_account_id' => $accountId,
            'title' => $validated['title'] ?? null,
            'content' => $validated['content'],
            'status' => $validated['status'] ?? 'draft',
            'visibility' => $validated['visibility'] ?? 'PUBLIC',
            'metadata' => [
                'character_count' => mb_strlen($validated['content']),
            ],
        ]);

        AuditLog::create([
            'user_id' => $request->user()->id,
            'action' => 'post.created',
            'entity_type' => 'post',
            'entity_id' => $post->id,
            'details' => ['status' => $post->status, 'title' => $post->title],
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
        ]);

        return response()->json([
            'message' => 'Post created successfully',
            'post' => $post->load(['linkedinAccount', 'schedule', 'media']),
        ], 201);
    }

    public function show(Request $request, int $id): JsonResponse
    {
        $post = $request->user()->posts()->with(['linkedinAccount', 'schedule', 'media', 'publishLogs', 'aiRequests'])->findOrFail($id);
        return response()->json(['post' => $post]);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $post = $request->user()->posts()->findOrFail($id);

        $validated = $request->validate([
            'title' => 'nullable|string|max:255',
            'content' => 'sometimes|required|string',
            'linkedin_account_id' => 'nullable|exists:linkedin_accounts,id',
            'status' => 'nullable|in:draft,review,approved,scheduled,published,failed',
            'visibility' => 'nullable|in:PUBLIC,CONNECTIONS',
        ]);

        if (isset($validated['content'])) {
            $metadata = $post->metadata ?? [];
            $metadata['character_count'] = mb_strlen($validated['content']);
            $validated['metadata'] = $metadata;
        }

        $post->update($validated);

        AuditLog::create([
            'user_id' => $request->user()->id,
            'action' => 'post.updated',
            'entity_type' => 'post',
            'entity_id' => $post->id,
            'details' => $validated,
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
        ]);

        return response()->json([
            'message' => 'Post updated successfully',
            'post' => $post->load(['linkedinAccount', 'schedule', 'media']),
        ]);
    }

    public function approve(Request $request, int $id): JsonResponse
    {
        $post = $request->user()->posts()->findOrFail($id);
        $post->update(['status' => 'approved']);

        AuditLog::create([
            'user_id' => $request->user()->id,
            'action' => 'post.approved',
            'entity_type' => 'post',
            'entity_id' => $post->id,
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
        ]);

        return response()->json([
            'message' => 'Post approved successfully',
            'post' => $post->load(['linkedinAccount', 'schedule']),
        ]);
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        $post = $request->user()->posts()->findOrFail($id);
        $post->delete();

        AuditLog::create([
            'user_id' => $request->user()->id,
            'action' => 'post.deleted',
            'entity_type' => 'post',
            'entity_id' => $id,
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
        ]);

        return response()->json(['message' => 'Post deleted successfully']);
    }
}

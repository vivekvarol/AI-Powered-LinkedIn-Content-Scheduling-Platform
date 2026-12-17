<?php

namespace App\Http\Controllers;

use App\Models\Post;
use App\Services\LinkedInPublishingService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PublishController extends Controller
{
    protected LinkedInPublishingService $publishingService;

    public function __construct(LinkedInPublishingService $publishingService)
    {
        $this->publishingService = $publishingService;
    }

    public function publishNow(Request $request, int $id): JsonResponse
    {
        $post = $request->user()->posts()->with(['linkedinAccount.token', 'schedule'])->findOrFail($id);

        try {
            $result = $this->publishingService->publish($post);

            return response()->json([
                'message' => 'Post published successfully to LinkedIn',
                'target_urn' => $result['target_urn'],
                'post' => $post->fresh(['linkedinAccount', 'publishLogs', 'schedule']),
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'error' => 'Publishing failed: ' . $e->getMessage(),
                'post' => $post->fresh(['linkedinAccount', 'publishLogs']),
            ], 500);
        }
    }
}

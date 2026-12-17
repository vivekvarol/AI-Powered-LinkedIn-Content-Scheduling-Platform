<?php

namespace App\Http\Controllers;

use App\Models\Post;
use App\Services\AiGenerationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AiGeneratorController extends Controller
{
    protected AiGenerationService $aiService;

    public function __construct(AiGenerationService $aiService)
    {
        $this->aiService = $aiService;
    }

    public function generate(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'topic' => 'required|string|max:500',
            'audience' => 'nullable|string|max:255',
            'tone' => 'nullable|string|max:255',
            'length' => 'nullable|string|max:100',
            'prompt' => 'nullable|string|max:1000',
            'save_as_draft' => 'nullable|boolean',
            'linkedin_account_id' => 'nullable|exists:linkedin_accounts,id',
        ]);

        $result = $this->aiService->generate($validated, $request->user());

        $post = null;
        if ($request->boolean('save_as_draft')) {
            $post = $request->user()->posts()->create([
                'linkedin_account_id' => $validated['linkedin_account_id'] ?? $request->user()->linkedinAccounts()->first()?->id,
                'title' => $validated['topic'],
                'content' => $result['content'],
                'status' => 'draft',
                'visibility' => 'PUBLIC',
                'metadata' => [
                    'ai_generated' => true,
                    'provider' => $result['provider'],
                    'ai_request_id' => $result['ai_request_id'],
                    'character_count' => mb_strlen($result['content']),
                ],
            ]);
        }

        return response()->json([
            'content' => $result['content'],
            'topic' => $result['topic'],
            'provider' => $result['provider'],
            'tokens_used' => $result['tokens_used'],
            'ai_request_id' => $result['ai_request_id'],
            'post' => $post,
        ]);
    }
}

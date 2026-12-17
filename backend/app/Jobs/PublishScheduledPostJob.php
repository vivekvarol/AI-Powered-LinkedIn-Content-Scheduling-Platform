<?php

namespace App\Jobs;

use App\Models\AuditLog;
use App\Models\Post;
use App\Services\LinkedInPublishingService;
use Carbon\Carbon;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;

class PublishScheduledPostJob implements ShouldQueue
{
    use Queueable, InteractsWithQueue, SerializesModels;

    public int $tries = 3;
    public array $backoff = [60, 300, 900]; // 1m, 5m, 15m exponential backoff

    protected int $postId;

    /**
     * Create a new job instance.
     */
    public function __construct(int $postId)
    {
        $this->postId = $postId;
    }

    /**
     * Execute the job.
     */
    public function handle(LinkedInPublishingService $publishingService): void
    {
        $post = Post::with(['linkedinAccount.token', 'schedule'])->find($this->postId);

        if (!$post) {
            Log::warning("PublishScheduledPostJob: Post ID {$this->postId} not found.");
            return;
        }

        // Prevent double publishing if already published
        if ($post->status === 'published') {
            Log::info("PublishScheduledPostJob: Post ID {$this->postId} is already published.");
            return;
        }

        // Update schedule status to processing
        if ($post->schedule) {
            $post->schedule->update(['status' => 'processing']);
        }

        try {
            $result = $publishingService->publish($post);

            Log::info("PublishScheduledPostJob: Successfully published post ID {$this->postId} to LinkedIn: " . ($result['target_urn'] ?? ''));
        } catch (\Exception $e) {
            Log::error("PublishScheduledPostJob: Failed publishing post ID {$this->postId}: " . $e->getMessage());

            if ($post->schedule) {
                $post->schedule->update([
                    'status' => $this->attempts() >= $this->tries ? 'failed' : 'pending',
                    'error_message' => $e->getMessage(),
                ]);
            }

            if ($this->attempts() >= $this->tries) {
                AuditLog::create([
                    'user_id' => $post->user_id,
                    'action' => 'queue.job_permanently_failed',
                    'entity_type' => 'post',
                    'entity_id' => $post->id,
                    'details' => ['error' => $e->getMessage(), 'attempts' => $this->attempts()],
                ]);
            }

            throw $e; // Triggers queue retry backoff
        }
    }
}

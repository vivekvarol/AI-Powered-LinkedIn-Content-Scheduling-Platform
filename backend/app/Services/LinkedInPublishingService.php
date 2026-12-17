<?php

namespace App\Services;

use App\Models\AuditLog;
use App\Models\Post;
use App\Models\PublishLog;
use Carbon\Carbon;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class LinkedInPublishingService
{
    protected string $apiVersion;

    public function __construct()
    {
        $this->apiVersion = config('services.linkedin.api_version', '202401');
    }

    /**
     * Publish a post to LinkedIn
     */
    public function publish(Post $post): array
    {
        $account = $post->linkedinAccount;
        if (!$account || !$account->token) {
            $this->recordFailure($post, 400, ['error' => 'No connected LinkedIn account or token found']);
            $post->update(['status' => 'failed']);
            throw new \Exception('No connected LinkedIn account or token found for post ID: ' . $post->id);
        }

        $token = $account->token;
        $accessToken = $token->access_token;

        // Build Payload - Supports both personal profile (urn:li:person) and company page (urn:li:organization)
        $authorUrn = $account->linkedin_id;
        if (!str_starts_with($authorUrn, 'urn:li:')) {
            $prefix = $account->account_type === 'organization' ? 'urn:li:organization:' : 'urn:li:person:';
            $authorUrn = $prefix . $authorUrn;
        }
        $payload = [
            'author' => $authorUrn,
            'commentary' => $post->content,
            'visibility' => $post->visibility ?: 'PUBLIC',
            'distribution' => [
                'feedDistribution' => 'MAIN_FEED',
                'targetEntities' => [],
                'thirdPartyDistributionChannels' => [],
            ],
            'lifecycleState' => 'PUBLISHED',
            'isReshareDisabledByAuthor' => false,
        ];

        // Check if mock mode is appropriate (mock access token or test mode)
        if (str_starts_with($accessToken, 'AQV_mock_') || config('app.env') === 'testing') {
            $mockPostUrn = 'urn:li:share:' . time() . rand(100, 999);
            
            $publishLog = PublishLog::create([
                'post_id' => $post->id,
                'linkedin_account_id' => $account->id,
                'attempt_number' => ($post->publishLogs()->count() + 1),
                'http_status' => 201,
                'request_payload' => $payload,
                'response_payload' => [
                    'id' => $mockPostUrn,
                    'lifecycleState' => 'PUBLISHED',
                    'mock' => true,
                    'message' => 'Published successfully via simulated LinkedIn API gateway',
                ],
                'linkedin_post_urn' => $mockPostUrn,
                'status' => 'success',
            ]);

            $post->update([
                'status' => 'published',
                'target_urn' => $mockPostUrn,
            ]);

            // Update schedule if one exists
            if ($post->schedule) {
                $post->schedule->update([
                    'status' => 'completed',
                    'executed_at' => Carbon::now(),
                ]);
            }

            AuditLog::create([
                'user_id' => $post->user_id,
                'action' => 'post.published',
                'entity_type' => 'post',
                'entity_id' => $post->id,
                'details' => ['target_urn' => $mockPostUrn, 'mode' => 'simulated'],
            ]);

            return [
                'success' => true,
                'target_urn' => $mockPostUrn,
                'log_id' => $publishLog->id,
            ];
        }

        // Live LinkedIn API Call
        try {
            $attemptNumber = $post->publishLogs()->count() + 1;

            $response = Http::withToken($accessToken)
                ->withHeaders([
                    'LinkedIn-Version' => $this->apiVersion,
                    'X-Restli-Protocol-Version' => '2.0.0',
                    'Content-Type' => 'application/json',
                ])
                ->post('https://api.linkedin.com/rest/posts', $payload);

            $httpStatus = $response->status();
            $responseBody = $response->json() ?? ['raw' => $response->body()];
            $postUrn = $response->header('x-restli-id') ?? ($responseBody['id'] ?? null);

            if ($response->successful()) {
                $publishLog = PublishLog::create([
                    'post_id' => $post->id,
                    'linkedin_account_id' => $account->id,
                    'attempt_number' => $attemptNumber,
                    'http_status' => $httpStatus,
                    'request_payload' => $payload,
                    'response_payload' => $responseBody,
                    'linkedin_post_urn' => $postUrn,
                    'status' => 'success',
                ]);

                $post->update([
                    'status' => 'published',
                    'target_urn' => $postUrn,
                ]);

                if ($post->schedule) {
                    $post->schedule->update([
                        'status' => 'completed',
                        'executed_at' => Carbon::now(),
                    ]);
                }

                AuditLog::create([
                    'user_id' => $post->user_id,
                    'action' => 'post.published',
                    'entity_type' => 'post',
                    'entity_id' => $post->id,
                    'details' => ['target_urn' => $postUrn, 'mode' => 'live'],
                ]);

                return [
                    'success' => true,
                    'target_urn' => $postUrn,
                    'log_id' => $publishLog->id,
                ];
            } else {
                $errorMessage = $responseBody['message'] ?? $response->body();
                $this->recordFailure($post, $httpStatus, $responseBody, $payload, $errorMessage, $attemptNumber);
                $post->update(['status' => 'failed']);
                throw new \Exception('LinkedIn API publishing failed: ' . $errorMessage);
            }
        } catch (\Exception $e) {
            Log::error('LinkedIn Publishing Exception', ['error' => $e->getMessage()]);
            $this->recordFailure($post, 500, ['error' => $e->getMessage()], $payload ?? [], $e->getMessage());
            $post->update(['status' => 'failed']);
            throw $e;
        }
    }

    protected function recordFailure(Post $post, int $status, array $response, array $payload = [], string $error = '', int $attempt = 1): void
    {
        PublishLog::create([
            'post_id' => $post->id,
            'linkedin_account_id' => $post->linkedin_account_id,
            'attempt_number' => $attempt,
            'http_status' => $status,
            'request_payload' => $payload,
            'response_payload' => $response,
            'error_message' => $error ?: json_encode($response),
            'status' => 'failed',
        ]);

        AuditLog::create([
            'user_id' => $post->user_id,
            'action' => 'post.publish_failed',
            'entity_type' => 'post',
            'entity_id' => $post->id,
            'details' => ['error' => $error, 'status' => $status],
        ]);
    }
}

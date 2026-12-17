<?php

namespace Tests\Feature;

use App\Models\LinkedinAccount;
use App\Models\LinkedinToken;
use App\Models\Post;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class LinkedInAgentApiTest extends TestCase
{
    use RefreshDatabase;

    protected User $user;
    protected LinkedinAccount $account;
    protected string $token;

    protected function setUp(): void
    {
        parent::setUp();

        // Create test user
        $this->user = User::factory()->create([
            'email' => 'admin@linkedin-agent.com',
            'name' => 'Alex Mercer',
            'password' => bcrypt('password123'),
        ]);

        $this->token = $this->user->createToken('test-token')->plainTextToken;

        // Create connected test account
        $this->account = LinkedinAccount::create([
            'user_id' => $this->user->id,
            'linkedin_id' => 'urn:li:person:DEVTEST',
            'name' => 'Alex Mercer',
            'email' => 'alex@example.com',
            'account_type' => 'person',
            'is_active' => true,
        ]);

        LinkedinToken::create([
            'linkedin_account_id' => $this->account->id,
            'access_token' => 'AQV_mock_token_for_tests',
            'expires_at' => Carbon::now()->addDays(30),
            'scopes' => ['openid', 'profile', 'w_member_social'],
        ]);
    }

    public function test_health_check_endpoint(): void
    {
        $response = $this->getJson('/api/health');

        $response->assertStatus(200)
            ->assertJson([
                'status' => 'healthy',
            ]);
    }

    public function test_auth_login(): void
    {
        $response = $this->postJson('/api/login', [
            'email' => 'admin@linkedin-agent.com',
            'password' => 'password123',
        ]);

        $response->assertStatus(200)
            ->assertJsonStructure(['token', 'user']);
    }

    public function test_get_posts_list(): void
    {
        Post::create([
            'user_id' => $this->user->id,
            'linkedin_account_id' => $this->account->id,
            'title' => 'Test Post',
            'content' => 'Test post content for LinkedIn #tech',
            'status' => 'draft',
        ]);

        $response = $this->withToken($this->token)->getJson('/api/posts');

        $response->assertStatus(200)
            ->assertJsonStructure(['posts']);
        $this->assertCount(1, $response->json('posts'));
    }

    public function test_ai_generation_endpoint(): void
    {
        $response = $this->withToken($this->token)->postJson('/api/ai/generate', [
            'topic' => 'Building autonomous AI agents',
            'audience' => 'Engineering Leaders',
            'tone' => 'Authoritative',
            'save_as_draft' => true,
        ]);

        $response->assertStatus(200)
            ->assertJsonStructure([
                'content',
                'topic',
                'provider',
                'tokens_used',
                'post' => ['id', 'content', 'status'],
            ]);

        $this->assertDatabaseHas('posts', [
            'title' => 'Building autonomous AI agents',
            'status' => 'draft',
        ]);
    }

    public function test_post_approval_flow(): void
    {
        $post = Post::create([
            'user_id' => $this->user->id,
            'linkedin_account_id' => $this->account->id,
            'title' => 'Unapproved Draft',
            'content' => 'Some valuable insight #architecture',
            'status' => 'draft',
        ]);

        $response = $this->withToken($this->token)->postJson("/api/posts/{$post->id}/approve");

        $response->assertStatus(200);
        $this->assertEquals('approved', $post->fresh()->status);
    }

    public function test_schedule_post_flow(): void
    {
        $post = Post::create([
            'user_id' => $this->user->id,
            'linkedin_account_id' => $this->account->id,
            'title' => 'Ready to schedule',
            'content' => 'Insight ready for tomorrow',
            'status' => 'approved',
        ]);

        $futureDate = Carbon::now()->addDays(2)->toIso8601String();

        $response = $this->withToken($this->token)->postJson("/api/posts/{$post->id}/schedule", [
            'scheduled_at' => $futureDate,
        ]);

        $response->assertStatus(200);
        $this->assertEquals('scheduled', $post->fresh()->status);
        $this->assertDatabaseHas('post_schedules', [
            'post_id' => $post->id,
            'status' => 'pending',
        ]);
    }

    public function test_publish_now_with_mock_gateway(): void
    {
        $post = Post::create([
            'user_id' => $this->user->id,
            'linkedin_account_id' => $this->account->id,
            'title' => 'Live Post Test',
            'content' => 'Immediate publishing test',
            'status' => 'approved',
        ]);

        $response = $this->withToken($this->token)->postJson("/api/posts/{$post->id}/publish");

        $response->assertStatus(200)
            ->assertJsonStructure(['message', 'target_urn']);

        $this->assertEquals('published', $post->fresh()->status);
        $this->assertDatabaseHas('publish_logs', [
            'post_id' => $post->id,
            'status' => 'success',
        ]);
    }

    public function test_post_creation_supports_company_organization_account(): void
    {
        $orgAccount = LinkedinAccount::create([
            'user_id' => $this->user->id,
            'linkedin_id' => 'urn:li:organization:99988877',
            'name' => 'Acme Corporation Page',
            'account_type' => 'organization',
            'is_active' => true,
        ]);

        $response = $this->withToken($this->token)->postJson('/api/posts', [
            'linkedin_account_id' => $orgAccount->id,
            'title' => 'Company announcement',
            'content' => 'Posting to company page',
        ]);

        $response->assertStatus(201)
            ->assertJsonPath('post.linkedin_account_id', $orgAccount->id);
    }

    public function test_publishing_supports_company_organization_account(): void
    {
        $orgAccount = LinkedinAccount::create([
            'user_id' => $this->user->id,
            'linkedin_id' => 'urn:li:organization:99988877',
            'name' => 'Acme Corporation Page',
            'account_type' => 'organization',
            'is_active' => true,
        ]);

        LinkedinToken::create([
            'linkedin_account_id' => $orgAccount->id,
            'access_token' => 'AQV_mock_token_org',
            'expires_at' => Carbon::now()->addDays(30),
            'scopes' => ['w_organization_social'],
        ]);

        $post = Post::create([
            'user_id' => $this->user->id,
            'linkedin_account_id' => $orgAccount->id,
            'title' => 'Org Post',
            'content' => 'Testing company page post',
            'status' => 'approved',
        ]);

        $response = $this->withToken($this->token)->postJson("/api/posts/{$post->id}/publish");

        $response->assertStatus(200)
            ->assertJsonStructure(['message', 'target_urn']);
        $this->assertEquals('published', $post->fresh()->status);
    }

    public function test_analytics_dashboard(): void
    {
        $response = $this->withToken($this->token)->getJson('/api/analytics/dashboard');

        $response->assertStatus(200)
            ->assertJsonStructure([
                'stats' => ['total', 'drafts', 'approved', 'scheduled', 'published', 'failed'],
                'upcoming_schedules',
                'recent_posts',
            ]);
    }
}


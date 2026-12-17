<?php

namespace Database\Seeders;

use App\Models\AiRequest;
use App\Models\AuditLog;
use App\Models\LinkedinAccount;
use App\Models\LinkedinToken;
use App\Models\Post;
use App\Models\PostSchedule;
use App\Models\PublishLog;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        // 1. Primary User
        $user = User::firstOrCreate(
            ['email' => 'admin@linkedin-agent.com'],
            [
                'name' => 'Alex Mercer',
                'password' => Hash::make('password123'),
            ]
        );

        // Generate Sanctum token for API & MCP testing
        $token = $user->createToken('default-api-token')->plainTextToken;

        // 2. Linked LinkedIn Account
        $account = LinkedinAccount::updateOrCreate(
            ['linkedin_id' => 'urn:li:person:DEV998877'],
            [
                'user_id' => $user->id,
                'name' => 'Alex Mercer',
                'vanity_name' => 'alex-mercer-tech',
                'email' => 'alex.mercer@innovate.io',
                'profile_picture_url' => 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
                'account_type' => 'person',
                'is_active' => true,
            ]
        );

        // 3. LinkedIn Token
        LinkedinToken::updateOrCreate(
            ['linkedin_account_id' => $account->id],
            [
                'access_token' => 'AQV_mock_access_token_linkedin_oauth2_verified',
                'refresh_token' => 'AQV_mock_refresh_token_valid',
                'expires_at' => Carbon::now()->addDays(55),
                'refresh_expires_at' => Carbon::now()->addDays(360),
                'scopes' => ['openid', 'profile', 'email', 'w_member_social'],
            ]
        );

        // 4. Sample Posts
        $postsData = [
            [
                'title' => 'The Shift from Monolith to AI Agent Architectures in 2026',
                'content' => "Most teams build AI features by gluing APIs together.\n\nThe real leverage comes when you treat the AI not as a feature, but as an autonomous agent with distinct tool boundaries.\n\n3 key lessons we learned building agentic pipelines:\n\n1. Deterministic Business Logic > LLM Hallucinations: Keep your security rules in the backend.\n2. MCP (Model Context Protocol) is the game changer: Standardized tool calling makes agents pluggable.\n3. Human-in-the-loop review retains brand authority.\n\nAre you currently integrating MCP servers into your product stack? Drop your thoughts below.\n\n#SoftwareEngineering #AI #SystemArchitecture #TechLeadership",
                'status' => 'published',
                'target_urn' => 'urn:li:share:7188291029381',
                'visibility' => 'PUBLIC',
                'created_at' => Carbon::now()->subDays(2),
            ],
            [
                'title' => '5 High-Impact Habits for Senior Engineers',
                'content' => "Code is only 30% of engineering leadership.\n\nThe other 70% is clarity of thought and execution alignment.\n\nHere are 5 habits that changed my trajectory:\n- Write RFCs before writing PRs.\n- Optimize for maintainability over clever one-liners.\n- Protect 2-hour deep work blocks relentlessly.\n- Praise teammates publicly, give constructive feedback 1-on-1.\n- Always tie technical debt repayment to customer outcomes.\n\nWhat would you add to this list?\n\n#Engineering #CareerGrowth #TechMentorship #Productivity",
                'status' => 'scheduled',
                'visibility' => 'PUBLIC',
                'created_at' => Carbon::now()->subHours(8),
            ],
            [
                'title' => 'Why Developer Experience (DX) Directly Drives Company ARR',
                'content' => "Slow CI/CD pipelines don't just frustrate engineers.\nThey silently drain quarterly revenue velocity.\n\nWhen a deploy takes 45 minutes instead of 4 minutes, context switching spikes, feedback loops collapse, and product release cadences freeze.\n\nInvesting in CI speed and modern test infrastructure is one of the highest ROI investments a VP of Eng can make.\n\n#DeveloperExperience #DevOps #EngineeringLeadership #Startups",
                'status' => 'approved',
                'visibility' => 'PUBLIC',
                'created_at' => Carbon::now()->subHours(3),
            ],
            [
                'title' => 'Autonomous Agent Workflows in Enterprise Production',
                'content' => "Drafting thoughts on how agentic systems with Model Context Protocol (MCP) differ from legacy RPA bots...\n\nDrafting in progress...",
                'status' => 'draft',
                'visibility' => 'PUBLIC',
                'created_at' => Carbon::now()->subHours(1),
            ],
        ];

        foreach ($postsData as $index => $data) {
            $post = Post::create([
                'user_id' => $user->id,
                'linkedin_account_id' => $account->id,
                'title' => $data['title'],
                'content' => $data['content'],
                'status' => $data['status'],
                'visibility' => $data['visibility'],
                'target_urn' => $data['target_urn'] ?? null,
                'metadata' => ['character_count' => mb_strlen($data['content'])],
                'created_at' => $data['created_at'],
            ]);

            // Add schedule for scheduled post
            if ($post->status === 'scheduled') {
                PostSchedule::create([
                    'post_id' => $post->id,
                    'scheduled_at' => Carbon::now()->addDay()->setHour(14)->setMinute(30),
                    'timezone' => 'UTC',
                    'status' => 'pending',
                ]);
            }

            // Add publish log for published post
            if ($post->status === 'published') {
                PublishLog::create([
                    'post_id' => $post->id,
                    'linkedin_account_id' => $account->id,
                    'attempt_number' => 1,
                    'http_status' => 201,
                    'request_payload' => ['author' => $account->linkedin_id, 'visibility' => 'PUBLIC'],
                    'response_payload' => ['id' => $post->target_urn, 'status' => 'LIVE'],
                    'linkedin_post_urn' => $post->target_urn,
                    'status' => 'success',
                ]);
            }
        }

        // 5. Sample AI Request
        AiRequest::create([
            'user_id' => $user->id,
            'prompt' => 'Write a viral LinkedIn post about the architectural shift to autonomous AI agents and MCP in 2026',
            'parameters' => [
                'topic' => 'AI Agent Architectures & MCP',
                'tone' => 'Thought Leadership / Authoritative',
                'audience' => 'Engineering Leaders & CTOs',
                'length' => 'Medium (150-250 words)',
            ],
            'response_content' => "Most teams build AI features by gluing APIs together...",
            'tokens_used' => 380,
            'provider' => 'gemini',
            'model' => 'gemini-1.5-flash',
            'status' => 'completed',
        ]);

        // 6. Audit Log
        AuditLog::create([
            'user_id' => $user->id,
            'action' => 'system.seeded',
            'entity_type' => 'system',
            'entity_id' => $user->id,
            'details' => ['message' => 'Initial test dataset and seed configuration created'],
            'ip_address' => '127.0.0.1',
            'user_agent' => 'Seeder CLI',
        ]);
    }
}

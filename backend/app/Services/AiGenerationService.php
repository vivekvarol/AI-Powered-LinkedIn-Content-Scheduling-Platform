<?php

namespace App\Services;

use App\Models\AiRequest;
use App\Models\AuditLog;
use App\Models\User;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class AiGenerationService
{
    protected string $provider;
    protected string $geminiApiKey;
    protected string $openaiApiKey;
    protected string $model;

    public function __construct()
    {
        $this->provider = config('services.ai.provider', 'gemini');
        $this->geminiApiKey = config('services.ai.gemini_api_key') ?? env('GEMINI_API_KEY', '');
        $this->openaiApiKey = config('services.ai.openai_api_key') ?? env('OPENAI_API_KEY', '');
        $this->model = config('services.ai.model', 'gemini-1.5-flash');
    }

    /**
     * Generate LinkedIn post content using AI
     */
    public function generate(array $params, ?User $user = null): array
    {
        $topic = $params['topic'] ?? 'Building in Public';
        $audience = $params['audience'] ?? 'Tech Professionals & Leaders';
        $tone = $params['tone'] ?? 'Engaging, Authoritative and Value-Packed';
        $length = $params['length'] ?? 'Medium (150-250 words)';
        $additionalPrompt = $params['prompt'] ?? '';

        $systemPrompt = <<<PROMPT
You are a world-class LinkedIn ghostwriter and B2B growth strategist.
Write a compelling, high-converting LinkedIn post based on the following specifications:
- Topic: {$topic}
- Target Audience: {$audience}
- Tone: {$tone}
- Desired Length: {$length}
- Extra Context: {$additionalPrompt}

Structure requirements:
1. Hook: 1-2 punchy lines that stop the scroll without cheap clickbait.
2. The Reframe: Challenge common wisdom or introduce a non-obvious insight.
3. The Meat: 3-5 concise bullet points or takeaways with practical value.
4. The Takeaway: 1-2 closing sentences driving clarity.
5. Call to Action (CTA): A question inviting thoughtful comments.
6. 3-5 relevant hashtags at the bottom.
Do NOT include markdown titles like "# Hook" or "**The Reframe**" in the final output. Return ONLY the ready-to-post text.
PROMPT;

        $generatedContent = '';
        $tokensUsed = 0;
        $actualModel = $this->model;
        $actualProvider = $this->provider;

        // Try Gemini if API key is present
        if ($this->geminiApiKey && ($this->provider === 'gemini' || empty($this->openaiApiKey))) {
            try {
                $response = Http::withHeaders(['Content-Type' => 'application/json'])
                    ->post("https://generativelanguage.googleapis.com/v1beta/models/{$this->model}:generateContent?key={$this->geminiApiKey}", [
                        'contents' => [
                            ['parts' => [['text' => $systemPrompt]]]
                        ]
                    ]);

                if ($response->successful()) {
                    $json = $response->json();
                    $generatedContent = $json['candidates'][0]['content']['parts'][0]['text'] ?? '';
                    $tokensUsed = $json['usageMetadata']['totalTokenCount'] ?? 250;
                    $actualProvider = 'gemini';
                }
            } catch (\Exception $e) {
                Log::warning('Gemini generation failed, falling back: ' . $e->getMessage());
            }
        }

        // Try OpenAI if configured and Gemini didn't return
        if (empty($generatedContent) && $this->openaiApiKey) {
            try {
                $response = Http::withToken($this->openaiApiKey)
                    ->post('https://api.openai.com/v1/chat/completions', [
                        'model' => 'gpt-4o-mini',
                        'messages' => [
                            ['role' => 'system', 'content' => 'You are an elite LinkedIn content creator.'],
                            ['role' => 'user', 'content' => $systemPrompt],
                        ],
                        'temperature' => 0.7,
                    ]);

                if ($response->successful()) {
                    $json = $response->json();
                    $generatedContent = $json['choices'][0]['message']['content'] ?? '';
                    $tokensUsed = $json['usage']['total_tokens'] ?? 280;
                    $actualProvider = 'openai';
                    $actualModel = 'gpt-4o-mini';
                }
            } catch (\Exception $e) {
                Log::warning('OpenAI generation failed: ' . $e->getMessage());
            }
        }

        // Intelligent algorithmic generator fallback (for local development / offline testing)
        if (empty($generatedContent)) {
            $generatedContent = $this->synthesizePost($topic, $audience, $tone);
            $tokensUsed = str_word_count($generatedContent) * 2;
            $actualProvider = 'synthesizer-engine';
            $actualModel = 'rules-v1';
        }

        // Clean any markdown fences if present
        $cleanContent = trim(preg_replace('/^```[a-z]*\s*|\s*```$/i', '', $generatedContent));

        // Save AI Request record
        $aiRequest = AiRequest::create([
            'user_id' => $user?->id,
            'prompt' => $systemPrompt,
            'parameters' => $params,
            'response_content' => $cleanContent,
            'tokens_used' => $tokensUsed,
            'provider' => $actualProvider,
            'model' => $actualModel,
            'status' => 'completed',
        ]);

        AuditLog::create([
            'user_id' => $user?->id,
            'action' => 'ai.post_generated',
            'entity_type' => 'ai_request',
            'entity_id' => $aiRequest->id,
            'details' => ['topic' => $topic, 'provider' => $actualProvider],
        ]);

        return [
            'content' => $cleanContent,
            'ai_request_id' => $aiRequest->id,
            'provider' => $actualProvider,
            'tokens_used' => $tokensUsed,
            'topic' => $topic,
        ];
    }

    protected function synthesizePost(string $topic, string $audience, string $tone): string
    {
        $tag = '#' . preg_replace('/[^A-Za-z0-9]/', '', ucwords($topic));
        return "Most teams approach {$topic} completely backwards.\n\n" .
               "They focus on quick vanity wins instead of building durable, scalable systems.\n\n" .
               "If you are leading {$audience}, here are 4 foundational principles that actually move the needle:\n\n" .
               "1. Simplify Before You Automate: Adding complexity to an ambiguous process multiplies friction.\n" .
               "2. Real-Time Feedback Loops: Tight iteration beats elaborate 6-month roadmaps every single time.\n" .
               "3. High-Leverage Tooling: Empower your team with modern protocols and autonomous agentic workflows.\n" .
               "4. Consistent Human Oversight: Technology executes the heavy lifting; judgment and direction remain yours.\n\n" .
               "When you shift your mindset from reactive firefighting to proactive system design, the results compound rapidly.\n\n" .
               "How is your team tackling {$topic} this quarter? I'd love to hear your experiences below.\n\n" .
               "{$tag} #Innovation #Leadership #SystemsThinking #FutureOfWork";
    }
}

<?php

namespace App\Services;

use App\Models\LinkedinAccount;
use App\Models\LinkedinToken;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class LinkedInOAuthService
{
    protected string $clientId;
    protected string $clientSecret;
    protected string $redirectUri;
    protected string $apiVersion;
    protected string $scopes;

    public function __construct()
    {
        $this->clientId = config('services.linkedin.client_id') ?? '';
        $this->clientSecret = config('services.linkedin.client_secret') ?? '';
        $this->redirectUri = config('services.linkedin.redirect_uri') ?? '';
        $this->apiVersion = config('services.linkedin.api_version') ?? '202401';
        $this->scopes = config('services.linkedin.scopes') ?? 'openid profile email w_member_social';
    }

    /**
     * Generate LinkedIn OAuth 2.0 Authorization URL
     */
    public function getAuthorizationUrl(string $state): string
    {
        $query = http_build_query([
            'response_type' => 'code',
            'client_id' => $this->clientId,
            'redirect_uri' => $this->redirectUri,
            'state' => $state,
            'scope' => str_replace(',', ' ', $this->scopes),
        ]);

        return 'https://www.linkedin.com/oauth/v2/authorization?' . $query;
    }

    /**
     * Exchange authorization code for access and refresh tokens
     */
    public function exchangeCodeForToken(string $code): array
    {
        // Mock fallback for local testing if mock code passed
        if (str_starts_with($code, 'mock_code_')) {
            return [
                'access_token' => 'AQV_mock_token_' . bin2hex(random_bytes(16)),
                'expires_in' => 5184000, // 60 days
                'refresh_token' => 'AQV_refresh_' . bin2hex(random_bytes(16)),
                'refresh_token_expires_in' => 31536000,
                'scope' => $this->scopes,
            ];
        }

        $response = Http::asForm()->post('https://www.linkedin.com/oauth/v2/accessToken', [
            'grant_type' => 'authorization_code',
            'code' => $code,
            'redirect_uri' => $this->redirectUri,
            'client_id' => $this->clientId,
            'client_secret' => $this->clientSecret,
        ]);

        if ($response->failed()) {
            Log::error('LinkedIn OAuth Token Exchange Failed', ['body' => $response->body()]);
            throw new \Exception('Failed to exchange LinkedIn authorization code: ' . $response->body());
        }

        return $response->json();
    }

    /**
     * Fetch user profile via OpenID userinfo or LinkedIn API
     */
    public function fetchUserProfile(string $accessToken): array
    {
        if (str_starts_with($accessToken, 'AQV_mock_')) {
            return [
                'sub' => 'DEV_USER_' . rand(1000, 9999),
                'name' => 'Alex Mercer',
                'email' => 'alex.mercer@innovate.io',
                'picture' => 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
            ];
        }

        $response = Http::withToken($accessToken)
            ->withHeaders([
                'LinkedIn-Version' => $this->apiVersion,
                'X-Restli-Protocol-Version' => '2.0.0',
            ])
            ->get('https://api.linkedin.com/v2/userinfo');

        if ($response->failed()) {
            Log::error('LinkedIn fetch userinfo failed', ['body' => $response->body()]);
            throw new \Exception('Failed to fetch LinkedIn profile: ' . $response->body());
        }

        return $response->json();
    }

    /**
     * Save or update connected LinkedIn account and encrypted token
     */
    public function saveAccountAndToken(User $user, array $tokenData, array $profileData): LinkedinAccount
    {
        $rawId = $profileData['sub'] ?? $profileData['id'] ?? uniqid();
        $isOrg = ($profileData['account_type'] ?? '') === 'organization' || str_starts_with($rawId, 'urn:li:organization:');
        $cleanId = preg_replace('/^urn:li:[^:]+:/', '', $rawId);
        $linkedinId = $isOrg ? 'urn:li:organization:' . $cleanId : 'urn:li:person:' . $cleanId;
        $accountType = $isOrg ? 'organization' : 'person';

        $account = LinkedinAccount::updateOrCreate(
            ['linkedin_id' => $linkedinId],
            [
                'user_id' => $user->id,
                'name' => $profileData['name'] ?? 'LinkedIn User',
                'vanity_name' => $profileData['vanityName'] ?? null,
                'email' => $profileData['email'] ?? null,
                'profile_picture_url' => $profileData['picture'] ?? null,
                'account_type' => $accountType,
                'is_active' => true,
            ]
        );

        $expiresIn = (int) ($tokenData['expires_in'] ?? 5184000);
        $refreshExpiresIn = (int) ($tokenData['refresh_token_expires_in'] ?? 31536000);

        LinkedinToken::updateOrCreate(
            ['linkedin_account_id' => $account->id],
            [
                'access_token' => $tokenData['access_token'],
                'refresh_token' => $tokenData['refresh_token'] ?? null,
                'expires_at' => Carbon::now()->addSeconds($expiresIn),
                'refresh_expires_at' => isset($tokenData['refresh_token']) ? Carbon::now()->addSeconds($refreshExpiresIn) : null,
                'scopes' => explode(' ', (string) ($tokenData['scope'] ?? $this->scopes)),
            ]
        );

        return $account->fresh(['token']);
    }

    /**
     * Refresh OAuth 2.0 access token using refresh token
     */
    public function refreshToken(LinkedinToken $token): array
    {
        if (str_starts_with($token->access_token, 'AQV_mock_')) {
            $token->update([
                'expires_at' => Carbon::now()->addDays(60),
            ]);
            return ['status' => 'success', 'refreshed' => true];
        }

        $response = Http::asForm()->post('https://www.linkedin.com/oauth/v2/accessToken', [
            'grant_type' => 'refresh_token',
            'refresh_token' => $token->refresh_token,
            'client_id' => $this->clientId,
            'client_secret' => $this->clientSecret,
        ]);

        if ($response->failed()) {
            throw new \Exception('Failed to refresh LinkedIn token: ' . $response->body());
        }

        $data = $response->json();
        $token->update([
            'access_token' => $data['access_token'],
            'expires_at' => Carbon::now()->addSeconds((int) $data['expires_in']),
        ]);

        return $data;
    }
}

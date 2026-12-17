<?php

namespace App\Http\Controllers;

use App\Models\AuditLog;
use App\Models\LinkedinAccount;
use App\Services\LinkedInOAuthService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class LinkedInAccountController extends Controller
{
    protected LinkedInOAuthService $oauthService;

    public function __construct(LinkedInOAuthService $oauthService)
    {
        $this->oauthService = $oauthService;
    }

    public function index(Request $request): JsonResponse
    {
        $accounts = $request->user()->linkedinAccounts()->with('token')->get()->map(function ($acc) {
            return [
                'id' => $acc->id,
                'linkedin_id' => $acc->linkedin_id,
                'name' => $acc->name,
                'vanity_name' => $acc->vanity_name,
                'email' => $acc->email,
                'profile_picture_url' => $acc->profile_picture_url,
                'account_type' => $acc->account_type,
                'is_active' => $acc->is_active,
                'token_expires_at' => $acc->token?->expires_at?->toIso8601String(),
                'is_token_expired' => $acc->token?->isExpired() ?? true,
                'scopes' => $acc->token?->scopes ?? [],
            ];
        });

        return response()->json(['accounts' => $accounts]);
    }

    public function getAuthUrl(Request $request): JsonResponse
    {
        $state = Str::random(32);
        session(['linkedin_oauth_state' => $state]);
        $url = $this->oauthService->getAuthorizationUrl($state);

        return response()->json([
            'url' => $url,
            'state' => $state,
        ]);
    }

    public function handleCallback(Request $request)
    {
        $code = $request->input('code');

        if (!$code) {
            $errorMsg = $request->input('error_description') ?? $request->input('error') ?? 'No authorization code received from LinkedIn';
            if ($request->expectsJson() || $request->isMethod('post')) {
                return response()->json(['error' => $errorMsg], 400);
            }
            return redirect('http://localhost:5173?error=' . urlencode($errorMsg));
        }

        try {
            $tokenData = $this->oauthService->exchangeCodeForToken($code);
            $profileData = $this->oauthService->fetchUserProfile($tokenData['access_token']);
            
            $user = $request->user() ?? \App\Models\User::first();
            if (!$user) {
                throw new \Exception('No user account found in database to associate LinkedIn profile.');
            }

            $account = $this->oauthService->saveAccountAndToken($user, $tokenData, $profileData);

            AuditLog::create([
                'user_id' => $user->id,
                'action' => 'account.connected',
                'entity_type' => 'linkedin_account',
                'entity_id' => $account->id,
                'details' => ['name' => $account->name, 'linkedin_id' => $account->linkedin_id],
                'ip_address' => $request->ip(),
                'user_agent' => $request->userAgent(),
            ]);

            if ($request->expectsJson() || $request->isMethod('post')) {
                return response()->json([
                    'message' => 'LinkedIn account connected successfully',
                    'account' => $account,
                ]);
            }

            return redirect('http://localhost:5173?connected=true');
        } catch (\Exception $e) {
            if ($request->expectsJson() || $request->isMethod('post')) {
                return response()->json(['error' => $e->getMessage()], 400);
            }
            return redirect('http://localhost:5173?error=' . urlencode($e->getMessage()));
        }
    }

    public function disconnect(Request $request, int $id): JsonResponse
    {
        $account = $request->user()->linkedinAccounts()->findOrFail($id);
        $account->delete();

        AuditLog::create([
            'user_id' => $request->user()->id,
            'action' => 'account.disconnected',
            'entity_type' => 'linkedin_account',
            'entity_id' => $id,
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
        ]);

        return response()->json(['message' => 'LinkedIn account disconnected successfully']);
    }
}

<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Mailgun, Postmark, AWS and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

    'postmark' => [
        'key' => env('POSTMARK_API_KEY'),
    ],

    'resend' => [
        'key' => env('RESEND_API_KEY'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],

    'linkedin' => [
        'client_id' => env('LINKEDIN_CLIENT_ID', 'mock_client_id'),
        'client_secret' => env('LINKEDIN_CLIENT_SECRET', 'mock_client_secret'),
        'redirect_uri' => env('LINKEDIN_REDIRECT_URI', 'http://localhost:8000/api/linkedin/callback'),
        'api_version' => env('LINKEDIN_API_VERSION', '202503'),
        'scopes' => env('LINKEDIN_SCOPES', 'openid,profile,email,w_member_social'),
    ],

    'ai' => [
        'provider' => env('AI_PROVIDER', 'gemini'),
        'gemini_api_key' => env('GEMINI_API_KEY', ''),
        'openai_api_key' => env('OPENAI_API_KEY', ''),
        'model' => env('AI_MODEL', 'gemini-1.5-flash'),
    ],

];

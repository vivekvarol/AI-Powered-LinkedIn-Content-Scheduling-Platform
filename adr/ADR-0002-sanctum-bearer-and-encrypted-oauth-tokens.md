# ADR-0002: Laravel Sanctum Bearer Authentication and Encrypted OAuth Tokens

## Status
Accepted

## Context
The platform needs to authenticate both browser-based SPA sessions and headless API clients (such as the MCP server) while securely storing third-party LinkedIn OAuth 2.0 access and refresh tokens in the database.

## Decision Drivers
- Unified token-based authentication for both the React SPA and the Node.js MCP server
- Protection of sensitive third-party LinkedIn OAuth credentials at rest
- Native support within the Laravel ecosystem without introducing external auth infrastructure

## Considered Options
- Cookie/session-only authentication for web + separate API key mechanism for MCP
- Laravel Sanctum Bearer tokens for API clients + Laravel `encrypted` model casts for LinkedIn tokens

## Decision
Use Laravel Sanctum (`auth:sanctum`) to issue Bearer tokens via `POST /api/login` for all authenticated API consumers (SPA and MCP server). Store LinkedIn OAuth `access_token` and `refresh_token` values in `linkedin_tokens` using Laravel's `encrypted` Eloquent cast and mark them `$hidden` on serialization.

## Consequences
### Positive
- Single authentication mechanism across browser and CLI/MCP clients
- LinkedIn OAuth tokens are encrypted at rest using the application's `APP_KEY` and never exposed in JSON responses

### Negative / Trade-offs
- Compromising `APP_KEY` would compromise encrypted tokens at rest, requiring careful key management
- Token rotation/revocation relies on Sanctum token lifecycle management

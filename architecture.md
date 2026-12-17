# System Architecture

LinkAgent is a containerized full-stack platform for AI-assisted LinkedIn content creation, approval workflows, scheduled publishing, and analytics, complemented by a Model Context Protocol (MCP) server for external AI assistant integration.

## Architecture Diagram

```mermaid
flowchart TD
    User["User (Web Browser)"] -->|HTTPS / HTTP| Frontend["React SPA (Vite + Nginx)"]
    AIClient["AI Assistant / MCP Client"] -->|stdio (MCP)| MCP["MCP Server (Node.js)"]

    Frontend -->|"/api/* (REST + Bearer Token)"| Backend["Laravel 12 API Backend (PHP 8.2)"]
    MCP -->|"HTTP REST + Bearer Token"| Backend

    Backend -->|"Eloquent ORM"| DB[("PostgreSQL 16 / SQLite")]
    Backend -->|"Dispatch Jobs"| Queue[("Redis 7 / Database Queue")]

    Scheduler["Laravel Scheduler (schedule:work)"] -->|"Every Minute: linkedin:process-schedules"| DB
    Scheduler -->|"Enqueue Due Posts"| Queue
    Worker["Laravel Queue Worker (queue:work)"] -->|"Consume Publish Jobs"| Queue
    Worker -->|"Update Status & Logs"| DB

    Backend -->|"Content Generation"| AI["AI Providers (Google Gemini / OpenAI)"]
    Backend -->|"OAuth 2.0 & Userinfo"| LinkedInAuth["LinkedIn OAuth 2.0"]
    Worker -->|"REST Posts API"| LinkedInAPI["LinkedIn REST API"]
    Backend -->|"Immediate Publish"| LinkedInAPI
```

## Component Responsibilities

- **React SPA (`frontend/`)**: Single-page dashboard built with React 19 and Vite. Provides views for analytics, AI post generation, draft management/approval, calendar scheduling, connected LinkedIn accounts, and publishing/audit logs. In Docker, Nginx serves the static bundle and reverse-proxies `/api/` requests to the backend.
- **MCP Server (`mcp-server/`)**: Node.js service implementing the Model Context Protocol over `stdio`. Exposes 8 tools (`generate_linkedin_post`, `list_drafts`, `get_post`, `update_post`, `approve_post`, `schedule_post`, `publish_post`, `get_publishing_history`) that translate into authenticated HTTP requests against the Laravel API.
- **Laravel 12 API Backend (`backend/`)**: Core REST API handling authentication (Laravel Sanctum), post lifecycle management, AI content generation orchestration, LinkedIn OAuth 2.0 flows, immediate publishing, scheduling, and analytics/audit logging.
- **PostgreSQL 16 / SQLite (`DB`)**: Primary relational data store for users, Sanctum personal access tokens, LinkedIn accounts, encrypted OAuth tokens, posts, media metadata, schedules, AI request logs, publish logs, and audit logs.
- **Redis 7 (`Queue`)**: In-memory store backing asynchronous job queues in Docker/production deployments (with a database queue fallback for local development).
- **Laravel Scheduler (`scheduler`)**: Runs `php artisan schedule:work` to execute `linkedin:process-schedules` every minute, finding due `pending` schedules and dispatching `PublishScheduledPostJob` jobs.
- **Laravel Queue Worker (`queue-worker`)**: Runs `php artisan queue:work` to execute `PublishScheduledPostJob` asynchronously with retry backoff (3 attempts: 1m, 5m, 15m).
- **AI Providers (`AI`)**: External LLM APIs (Google Gemini and OpenAI) used to generate structured post drafts, with a local fallback mode when no API key is configured.
- **LinkedIn OAuth 2.0 & REST API**: External identity provider for OAuth 2.0 authorization code exchange and profile retrieval, and the LinkedIn REST Posts API for publishing to personal profiles or organization pages.

## Data Flow

### 1. AI Content Generation & Draft Creation
1. The user submits a topic, target audience, tone, and length in the React dashboard (or via the MCP `generate_linkedin_post` tool).
2. The frontend/MCP client sends `POST /api/ai/generate` with a Sanctum Bearer token.
3. `AiGeneratorController` delegates to `AiGenerationService`, which calls the configured AI provider (Gemini or OpenAI, falling back to a local synthesizer if unavailable).
4. The backend records the prompt, provider, model, and token count in `ai_requests`, optionally creates a `draft` record in `posts` and an entry in `audit_logs`, and returns the generated content.

### 2. Scheduled Post Publishing
1. An authenticated user approves a draft (`POST /api/posts/{id}/approve`) and schedules it (`POST /api/posts/{id}/schedule`), creating a `pending` row in `post_schedules`.
2. Every minute, the `scheduler` container runs `linkedin:process-schedules`, querying `post_schedules` for due `pending` entries (`scheduled_at <= now`).
3. For each due schedule, the command marks it `processing` and dispatches `PublishScheduledPostJob` to the queue.
4. The `queue-worker` picks up the job, loads the post and encrypted LinkedIn OAuth token from `linkedin_tokens`, and calls `LinkedInPublishingService` to post to `https://api.linkedin.com/rest/posts`.
5. On success, the service records the response and share URN in `publish_logs`, marks the post `published` and the schedule `completed`, and writes an `audit_logs` entry. On failure, the job retries with exponential backoff (`60s`, `300s`, `900s`).

## Deployment Topology

The repository includes a `docker-compose.yml` defining 7 containers on an isolated bridge network (`linkagent_network`):

- `linkagent_postgres` (`postgres:16-alpine`, port `5432`, persistent volume `postgres_data`)
- `linkagent_redis` (`redis:7-alpine`, port `6379`, persistent volume `redis_data`)
- `linkagent_backend` (`php:8.2-cli-alpine`, port `8000`, serves Laravel API)
- `linkagent_queue_worker` (`php:8.2-cli-alpine`, runs `php artisan queue:work redis --sleep=3 --tries=3 --timeout=90`)
- `linkagent_scheduler` (`php:8.2-cli-alpine`, runs `php artisan schedule:work`)
- `linkagent_frontend` (`node:22-alpine` build -> `nginx:alpine`, port `3000:80`, serves SPA and proxies `/api/` to `backend:8000`)
- `linkagent_mcp_server` (`node:22-alpine`, connects to `http://backend:8000/api`)

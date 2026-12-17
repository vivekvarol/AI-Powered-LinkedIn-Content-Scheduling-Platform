# LinkAgent

An AI-powered LinkedIn content creation, approval, scheduling, and publishing platform with a Model Context Protocol (MCP) server for AI assistant integration.

## What This Project Does

LinkAgent streamlines the end-to-end workflow of planning, writing, approving, and publishing LinkedIn content from a single web dashboard. Users can connect personal or organization LinkedIn accounts via OAuth 2.0, generate structured post drafts using configurable AI providers (Google Gemini or OpenAI), and review or refine drafts before they ever go live.

Once a post is approved, it can be published immediately or scheduled for a future date and time on an interactive calendar. A background scheduler and queue worker automatically handle timed deliveries, retry transient failures, and record detailed publishing and audit logs so teams have full visibility into every post.

Beyond the web interface, LinkAgent includes a Model Context Protocol (MCP) server that lets compatible AI assistants draft, list, approve, schedule, and publish LinkedIn posts directly through standardized tool calls backed by the same authenticated API.

## Architecture

See [docs/architecture.md](docs/architecture.md) for detailed component responsibilities, data flows, and deployment topology.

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

## Tech Stack

| Layer | Technology | Why It Was Chosen |
| --- | --- | --- |
| Frontend | React 19, Vite 8, `lucide-react` | Fast component-based SPA development, modern build tooling, and clean icon system. |
| Backend | PHP 8.2, Laravel 12 | Mature REST API framework with built-in ORM, validation, encryption, queues, and task scheduling. |
| Authentication | Laravel Sanctum 4, LinkedIn OAuth 2.0 | Unified Bearer token auth for SPA and MCP clients, plus standard OAuth 2.0 for LinkedIn accounts. |
| Database | PostgreSQL 16 (Docker) / SQLite (Local) | Reliable relational storage for posts, schedules, encrypted tokens, and audit trails; zero-config SQLite locally. |
| Queue & Scheduling | Redis 7, Laravel Queue & Scheduler | Non-blocking background job execution with exponential retry backoff and minute-level schedule polling. |
| AI Integration | Google Gemini API, OpenAI API | Configurable LLM providers for content generation with an offline local fallback for development. |
| MCP Integration | Node.js 22, `@modelcontextprotocol/sdk` | Standard `stdio` MCP server exposing platform capabilities to external AI assistants. |
| Deployment | Docker, Docker Compose, Nginx | Reproducible 7-container stack with Nginx serving the SPA and proxying `/api/` requests. |

## Prerequisites

- **Docker & Docker Compose** (for containerized setup), **OR** for local development:
  - PHP `^8.2` with Composer
  - Node.js `^22` with npm
  - SQLite (default local DB), PostgreSQL 16, or MySQL
  - Optional: Redis 7 (if using Redis instead of the `database` queue driver)

## Local Setup

### Option 1: Docker Compose (Full Stack)

1. Copy the root environment template and fill in your credentials:
   ```bash
   cp .env.example .env
   ```
2. Build and start all services (`postgres`, `redis`, `backend`, `queue-worker`, `scheduler`, `frontend`, `mcp-server`):
   ```bash
   docker-compose up --build -d
   ```
3. Run database migrations inside the backend container:
   ```bash
   docker-compose exec backend php artisan migrate --force
   ```
4. Access the dashboard at `http://localhost:3000` and the API at `http://localhost:8000/api`.

### Option 2: Local Development (Without Docker)

1. **Backend setup** (from `backend/`):
   ```bash
   cd backend
   composer run setup
   ```
   *(Runs `composer install`, copies `.env.example` to `.env` if missing, generates `APP_KEY`, runs `php artisan migrate --force`, and runs `npm install && npm run build`.)*

2. **Start backend API, queue listener, and logs** (from `backend/`):
   ```bash
   composer run dev
   ```
   *(Starts `php artisan serve`, `php artisan queue:listen`, `php artisan pail`, and Vite.)*

   To process scheduled posts locally, run the scheduler in another terminal:
   ```bash
   php artisan schedule:work
   ```

3. **Frontend dev server** (from `frontend/`, proxies `/api` to `http://127.0.0.1:8000`):
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

4. **MCP Server** (from `mcp-server/`):
   ```bash
   cd mcp-server
   cp .env.example .env
   npm install
   npm start
   ```

## Environment Variables

| Name | Purpose | Example Placeholder |
| --- | --- | --- |
| `APP_NAME` | Application display name | `LinkAgent` |
| `APP_ENV` | Runtime environment (`local`, `production`, `testing`) | `local` |
| `APP_KEY` | Laravel encryption key (used for cookies and encrypted OAuth tokens) | `base64:your_generated_app_key` |
| `APP_DEBUG` | Enables verbose debug output when `true` | `true` |
| `APP_URL` | Base URL of the backend service | `http://localhost:8000` |
| `DB_CONNECTION` | Database driver (`sqlite`, `pgsql`, `mysql`) | `sqlite` |
| `DB_HOST` | Database host (when using `pgsql` or `mysql`) | `127.0.0.1` |
| `DB_PORT` | Database port | `5432` |
| `DB_DATABASE` | Database name | `linkedin_agent` |
| `DB_USERNAME` | Database username | `your_db_user` |
| `DB_PASSWORD` | Database password | `your_db_password` |
| `REDIS_CLIENT` | PHP Redis client extension (`phpredis`) | `phpredis` |
| `REDIS_HOST` | Redis server hostname | `127.0.0.1` |
| `REDIS_PORT` | Redis server port | `6379` |
| `QUEUE_CONNECTION` | Queue backend (`database` or `redis`) | `database` |
| `LINKEDIN_CLIENT_ID` | LinkedIn OAuth 2.0 application client ID | `your_linkedin_client_id` |
| `LINKEDIN_CLIENT_SECRET` | LinkedIn OAuth 2.0 application client secret | `your_linkedin_client_secret` |
| `LINKEDIN_REDIRECT_URI` | OAuth callback URL registered with LinkedIn | `http://localhost:8000/api/linkedin/callback` |
| `LINKEDIN_API_VERSION` | LinkedIn REST API version header (`YYYYMM`) | `202401` |
| `LINKEDIN_SCOPES` | Comma-separated OAuth scopes | `openid,profile,email,w_member_social` |
| `AI_PROVIDER` | Preferred AI provider (`gemini` or `openai`) | `gemini` |
| `GEMINI_API_KEY` | Google Gemini API key | `your_gemini_api_key` |
| `OPENAI_API_KEY` | OpenAI API key | `your_openai_api_key` |
| `AI_MODEL` | Target AI model identifier | `gemini-1.5-flash` |
| `MCP_API_TOKEN` | Sanctum Bearer token used by the MCP server container | `your_sanctum_bearer_token` |
| `LARAVEL_API_URL` | Backend `/api` base URL for `mcp-server` | `http://localhost:8000/api` |
| `LARAVEL_API_TOKEN` | Sanctum Bearer token for standalone `mcp-server` | `your_sanctum_bearer_token` |

## API Overview

All endpoints below are prefixed with `/api`. Protected routes require `Authorization: Bearer <token>` via Laravel Sanctum.

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Public health check returning service status and timestamp |
| `POST` | `/api/login` | Authenticate user credentials and issue a Sanctum Bearer token |
| `GET` | `/api/linkedin/callback` | Public OAuth 2.0 browser redirect callback from LinkedIn |
| `GET` | `/api/user` | Get the authenticated user profile and connected LinkedIn accounts |
| `POST` | `/api/logout` | Revoke the current Sanctum access token |
| `GET` | `/api/linkedin/accounts` | List connected LinkedIn personal and organization accounts |
| `GET` | `/api/linkedin/auth-url` | Generate a LinkedIn OAuth 2.0 authorization URL |
| `POST` | `/api/linkedin/callback` | Exchange an OAuth authorization code and store encrypted tokens |
| `DELETE` | `/api/linkedin/accounts/{id}` | Disconnect a LinkedIn account |
| `GET` | `/api/posts` | List posts and drafts (filterable by status) |
| `POST` | `/api/posts` | Create a new post draft |
| `GET` | `/api/posts/{id}` | Retrieve a single post with its schedule and publish history |
| `PUT` | `/api/posts/{id}` | Update a post's title, content, status, or visibility |
| `POST` | `/api/posts/{id}/approve` | Advance a draft/review post to `approved` status |
| `DELETE` | `/api/posts/{id}` | Delete a post |
| `POST` | `/api/posts/{id}/publish` | Immediately publish a post to the connected LinkedIn account |
| `GET` | `/api/schedules` | List scheduled posts |
| `POST` | `/api/posts/{id}/schedule` | Schedule an approved post for future publication |
| `POST` | `/api/posts/{id}/cancel-schedule` | Cancel a pending post schedule |
| `POST` | `/api/ai/generate` | Generate a structured LinkedIn post using AI (and optionally save as draft) |
| `GET` | `/api/analytics/dashboard` | Retrieve dashboard summary metrics |
| `GET` | `/api/analytics/publishing-logs` | Retrieve LinkedIn publishing attempt logs and share URNs |
| `GET` | `/api/analytics/audit-logs` | Retrieve user and system audit trail entries |

## Project Structure

```text
.
├── backend/       # Laravel 12 REST API, Eloquent models, migrations, services, queue jobs, and scheduler
├── frontend/      # React 19 + Vite SPA dashboard with Nginx reverse-proxy configuration
├── mcp-server/    # Node.js Model Context Protocol (MCP) server exposing 8 tools over stdio
├── docs/          # System architecture documentation and Architecture Decision Records (ADRs)
├── docker-compose.yml  # Multi-container orchestration for Postgres, Redis, API, worker, scheduler, SPA, and MCP
└── .env.example   # Root environment variable template
```

## Design Decisions

Key architectural decisions are documented as ADRs in `docs/adr/`:

- [ADR-0001: Separate Laravel 12 API Backend and React 19 Vite SPA](docs/adr/ADR-0001-laravel-api-with-react-spa.md)
- [ADR-0002: Laravel Sanctum Bearer Authentication and Encrypted OAuth Tokens](docs/adr/ADR-0002-sanctum-bearer-and-encrypted-oauth-tokens.md)
- [ADR-0003: Redis Queue Worker and Minute-Level Scheduler for Post Publishing](docs/adr/ADR-0003-redis-queue-and-scheduler-for-publishing.md)
- [ADR-0004: Decoupled Node.js MCP Server Communicating Over HTTP API](docs/adr/ADR-0004-mcp-server-as-api-client.md)

## License

All rights reserved.

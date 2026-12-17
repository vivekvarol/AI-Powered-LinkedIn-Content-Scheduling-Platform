# ADR-0001: Separate Laravel 12 API Backend and React 19 Vite SPA

## Status
Accepted

## Context
The application requires both a rich interactive dashboard (calendar, AI post generator, draft review, analytics) and programmatic API access for an external Model Context Protocol (MCP) server. Using server-rendered Blade templates alone would couple the UI tightly to PHP rendering and make an API-first workflow harder to maintain.

## Decision Drivers
- Support multiple API consumers (web dashboard and Node.js MCP server) from a single backend
- Enable fast frontend iteration with modern React tooling and independent container builds
- Leverage Laravel's mature ecosystem for queues, scheduling, ORM, and OAuth integrations

## Considered Options
- Monolithic Laravel + Blade/Livewire application
- Separate Laravel 12 REST API backend and React 19 + Vite SPA frontend

## Decision
Use Laravel 12 as a dedicated REST API backend (`backend/`) paired with a React 19 + Vite SPA (`frontend/`). In development, Vite proxies `/api` requests to the Laravel server; in production Docker deployments, Nginx serves the built static assets and proxies `/api/` to the backend container.

## Consequences
### Positive
- Clean separation of concerns between UI state management and business/API logic
- Both the React SPA and the MCP server consume the exact same REST endpoints
- Independent build pipelines and Docker images for frontend and backend

### Negative / Trade-offs
- Requires managing CORS/proxy configuration between frontend and backend
- Two separate dependency trees (`composer.json` and `package.json`) to maintain

# ADR-0004: Decoupled Node.js MCP Server Communicating Over HTTP API

## Status
Accepted

## Context
To allow AI assistants and IDE agents to draft, review, schedule, and publish LinkedIn content, the system needs a Model Context Protocol (MCP) server. Because the core business logic, database models, and LinkedIn OAuth tokens live in Laravel, the MCP server needed a clean integration boundary.

## Decision Drivers
- Avoid duplicating database queries, validation, or LinkedIn publishing logic in Node.js
- Use the official `@modelcontextprotocol/sdk` in JavaScript/Node.js
- Enforce the same authentication and audit logging for AI tool calls as for human dashboard users

## Considered Options
- Direct database access from the Node.js MCP server
- Decoupled Node.js MCP server acting as an authenticated HTTP client to the Laravel REST API

## Decision
Implement `mcp-server/` as a standalone Node.js service using `@modelcontextprotocol/sdk` over `stdio` transport that delegates every tool invocation to the Laravel `/api` endpoints using a Sanctum Bearer token.

## Consequences
### Positive
- Single source of truth for validation, authorization, encryption, and audit logging in Laravel
- Zero duplicated business logic between the web UI and AI assistant integrations

### Negative / Trade-offs
- Adds a local HTTP hop per MCP tool call compared to direct database access
- Requires the Laravel API to be running and reachable whenever the MCP server is used

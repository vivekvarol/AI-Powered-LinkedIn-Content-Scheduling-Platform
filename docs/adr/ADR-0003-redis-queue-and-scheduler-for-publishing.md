# ADR-0003: Redis Queue Worker and Minute-Level Scheduler for Post Publishing

## Status
Accepted

## Context
Scheduled LinkedIn posts must be published reliably at user-specified future timestamps without blocking HTTP requests. External API calls to LinkedIn can experience transient network or rate-limit failures that require automatic retries.

## Decision Drivers
- Non-blocking HTTP request handling when scheduling posts
- Reliable execution of due posts on a predictable cadence
- Automatic retry handling with backoff for transient third-party API failures

## Considered Options
- Synchronous publishing or external cron scripts calling API endpoints directly
- Laravel Scheduler (`schedule:work`) dispatching queued jobs (`PublishScheduledPostJob`) processed by a dedicated queue worker

## Decision
Use Laravel's scheduler (`linkedin:process-schedules` running every minute with `withoutOverlapping()`) to scan `post_schedules` for due `pending` records and dispatch `PublishScheduledPostJob` onto the queue. In Docker, Redis 7 backs the queue and a dedicated `queue-worker` container processes jobs with 3 retry attempts and exponential backoff (`60s`, `300s`, `900s`). Local development can fall back to the `database` queue driver.

## Consequences
### Positive
- Resilient publishing with automatic retries, failure logging (`publish_logs`), and audit trails (`audit_logs`)
- Clean separation between scheduling discovery and actual API execution

### Negative / Trade-offs
- Requires running two additional long-lived processes (`scheduler` and `queue-worker`) in production
- Scheduling precision is bounded to 1-minute intervals

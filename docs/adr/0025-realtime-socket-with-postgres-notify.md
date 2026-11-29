# ADR 0025: Push Message Changes Over a WebSocket, Fanned Out with PostgreSQL NOTIFY

- Status: Accepted
- Date: 2026-11-29

## Context

Messages were polled: the web app read an open conversation every 20 seconds, the conversation list every 30 and the unread count every minute. A message took up to 20 seconds to show, and an idle open page kept asking. The API runs as several replicas behind one Service, so a message written through one replica must reach a browser connected to another. TODO.md asked for WebSockets for messages and public entries; this decision covers messages and leaves room for entries.

Options considered:

- **Server-sent events.** One-way, which fits, but a browser's `EventSource` cannot send `Authorization` either, and HTTP/1.1 limits a page to six connections per host, which several tabs would use up.
- **socket.io, or `@nestjs/websockets` with `@nestjs/platform-ws`.** Rooms, acknowledgements and fallbacks the app does not need, more dependencies, and the gateway runs only after the connection is accepted, so checks would close sockets instead of refusing upgrades.
- **Redis pub/sub between replicas.** Redis is optional (the rate limiter falls back to memory without it), so events would be lost where it is not configured or while it is down.
- **PostgreSQL `LISTEN`/`NOTIFY`.** Every replica already depends on the primary; a notification sent in a transaction is delivered only if it commits.

## Decision

- **Plain `ws` on the API's HTTP server** (`modules/realtime`), at `/api/realtime`, with every check made on the upgrade request before a socket exists: the path, the origin (the CORS list), the `publicSharing` flag, the access token offered as a subprotocol, revocations, a per-account connection rate in the throttler's storage, the account, and the open sockets per writer.
- **The push names what changed, not what it is:** `{"type":"conversation","conversationId":N}`, or `resync`. The browser reads the thread, the list and the counts through the REST routes, so no visibility rule is written twice and a push can never show more than a read would.
- **Fan-out through PostgreSQL:** the messages services call `pg_notify` inside the transaction that writes (the members are read in the same statement), and each replica keeps one dedicated `LISTEN` connection to the primary that delivers events to its own sockets. A lost connection is retried with backoff and followed by a `resync`.
- **Sessions:** revocations, password changes and resets and account deletion notify too, so every replica closes the writer's sockets and refuses older access tokens; a socket also closes when its access token expires.
- **Polling stays** as the fallback: every five minutes while the socket is open, at the old intervals while it is closed.

## Consequences

- A message shows within a fraction of a second, and an idle open page asks far less often.
- Each API replica holds one more PostgreSQL connection, outside its pool, which must reach the primary directly: `LISTEN` does not work through a transaction-mode connection pooler.
- `NOTIFY` is at most once: an event sent while a replica's connection is down is lost, which the `resync` after reconnecting and the slow polling cover. Payloads stay small (a group has at most 20 members).
- The ingress and the web image's NGINX must pass the upgrade and keep the connection open on `/api/realtime` ([Operations](../operations.md#real-time-socket)).
- Public entries can use the same socket and channel later with a new event type.

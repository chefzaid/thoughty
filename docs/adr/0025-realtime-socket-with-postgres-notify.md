# ADR 0025: Push Message and Public Entry Changes Over a WebSocket, Fanned Out with PostgreSQL NOTIFY

- Status: Accepted
- Date: 2026-11-29

## Context

Messages were polled: the web app read an open conversation every 20 seconds, the conversation list every 30 and the unread count every minute. A message took up to 20 seconds to show, and an idle open page kept asking. The API runs as several replicas behind one Service, so a message written through one replica must reach a browser connected to another. TODO.md asked for WebSockets for messages and public entries. This decision covered messages first; public entries (the bell, an open entry's comments and likes, and new entries in the feed) were added on 2026-11-29 on the same socket and channel, below.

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

### Public entries

- **Three more events, still naming only what changed:** `{"type":"activity"}` to a writer whose notifications changed (a like on their entry or comment, a comment, a follow or a request to follow, or one taken back), `{"type":"entry","entryId":N}` when a public entry's comments or likes change, and `{"type":"feed"}` when a writer one follows publishes a public entry. The bell reads its count, an open thread its comments and the entry its like count, and the feed offers **New entries · Show** without loading them, all through the REST routes, so blocks, mutes, moderation and followers by approval stay where they are.
- **An open entry: the server decides who hears, the client stays send-only.** Two designs were weighed: (a) the server tells the entry's writer and the writers who commented on it, whether or not they have it open, and the browser reads only the threads it has open; (b) the browser sends "watch entry N" frames for the entries it has open. (b) reaches every reader of an open entry, but it gives the client a vocabulary: frames to validate, a set of watched entries per socket to bound, and a read check on each watch, or else a way to learn activity on entries one may not read. The code had no reason to take that on: the thread was not polled at all before, the entry's writer and its commenters are the readers waiting for an answer, and each push costs those who do not have it open one ignored message. So (a): the socket still takes nothing but `ping`, and a reader who neither wrote nor commented sees new comments when they open the thread again, as before.
- **Fan-out cost: one `NOTIFY` per change, resolved by each replica among its own sockets.** Listing a popular writer's followers or an entry's commenters in the payload would grow with them, and `NOTIFY` payloads stop at 8,000 bytes. The events about entries carry one id (`entryId`, or the author's id for `published`); each replica, on receiving one, runs one indexed query restricted to the writers connected to it (`follower_id = ANY($connected)`), and none while no one is. The same query applies the rules a push must not break: an approved follow, no mute or block either way with the author; for an entry, its writer, and its commenters only while it is in the feed and they have no block with its writer.
- **When.** Like messages, the notification is sent after the write, or inside its transaction where there is one, so it leaves only for a write that committed; a sealed time capsule (always private) and an archived entry announce nothing, and a bulk publish announces once.

## Consequences

- A message shows within a fraction of a second, and an idle open page asks far less often.
- Each API replica holds one more PostgreSQL connection, outside its pool, which must reach the primary directly: `LISTEN` does not work through a transaction-mode connection pooler.
- `NOTIFY` is at most once: an event sent while a replica's connection is down is lost, which the `resync` after reconnecting and the slow polling cover. Payloads stay small (a group has at most 20 members).
- The ingress and the web image's NGINX must pass the upgrade and keep the connection open on `/api/realtime` ([Operations](../operations.md#real-time-socket)).
- Public entries use the same socket, channel and limits; an event about an entry or an author costs every replica with open sockets one indexed query, and a failed one loses only that push (`Real-time audience lookup failed`), which the slow polling covers.
- A reader of a public entry who neither wrote nor commented on it is not told about its new comments while it is open; giving them that would mean relaxing the send-only rule (design (b)) and is a separate decision.

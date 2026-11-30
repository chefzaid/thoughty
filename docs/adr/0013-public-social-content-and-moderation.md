# ADR 0013: Define Public Social Content and Moderation Before Building Feed Features

- Status: Accepted
- Date: 2026-06-05

## Context

The roadmap includes public feeds, follows, comments, likes, reports, bans, leaderboards, badges, and social sharing of AI chats. Those features change Thoughty from a primarily private journaling product into a mixed private/public platform.

The current `Entry.visibility` field supports `public` and `private`, but the implemented architecture still mostly assumes user-owned private workflows. A social feed introduces new concerns around discovery, moderation, abuse, privacy boundaries, notification volume, and public data retention.

## Decision

Before implementing feed or social interaction features, define a public-content and moderation model as an explicit architecture boundary.

- Treat public/social content as a separate product mode layered on top of journal entries, not as a casual extension of private-entry browsing.
- Keep private entries private by default; public exposure must require explicit user action.
- Model moderation state separately from ordinary entry visibility so content can be public, hidden, reported, under review, or removed without losing original ownership semantics.
- Add report records with reporter, target content, reason, status, reviewer/action metadata, and timestamps.
- Add ban or restriction records separately from the user profile so temporary and permanent enforcement can be audited.
- Define social write surfaces, such as comments and likes, with their own ownership, deletion, and abuse controls.
- Decide whether feed reads use direct relational queries initially or a dedicated projection once scale requires it.

The first implementation uses authenticated, direct relational reads. The community scope returns only visible, public, non-archived entries from active users other than the requester; the personal preview applies the same eligibility rules to the requester's entries. Feed responses expose only the author's ID, username, avatar URL, and whether the requester follows them alongside bounded entry fields. Follows are a separate `user_follows` relation; only authors with feed-eligible entries can be followed, and a **Following** scope applies the same eligibility rules to followed authors. Comments are a separate `entry_comments` relation that is only readable and writable while its entry is feed-eligible; the comment author and the entry owner can delete a comment, and social writes share a dedicated throttle. Likes on entries and comments are separate relations with one like per user and item, follow the same eligibility rule, and exclude self-likes so leaderboards cannot be inflated by authors. The leaderboard aggregates only feed-eligible content at read time, so moderation outcomes remove content from rankings immediately, and it ignores authors' comments on their own entries.

## Rationale

- Public social behavior has a different risk profile than private journaling.
- Moderation state should not be overloaded into `Entry.visibility`; visibility is a user intent, while moderation is platform enforcement.
- Report and enforcement workflows need auditability because they affect user access and content availability.
- A feed feature can start simple, but the ownership and moderation semantics need to be correct from the beginning.

## Consequences

- Feed, follow, comment, like, report, and ban work should not proceed as isolated UI additions.
- New database tables or projections are likely required for reports, follows, comments, likes, and enforcement actions.
- Public API endpoints will need stricter throttling and possibly spam/bot controls.
- Privacy and terms documentation will need updates before public social features are enabled.
- Leaderboards and badges should account for abuse and moderation outcomes rather than counting all activity blindly.

## Amendment (2026-11-29): entries shared with selected people

The owner decided that a writer can share an entry with chosen people instead of the whole feed: they choose its audience among their approved followers, one by one or from saved lists (such as "Family"); only those writers see it in the app, and nobody is told they were left out. This adds a third value to `Entry.visibility`, `selected`, which stays a user intent like `public`, so moderation remains separate and still hides such an entry. Its readers are relations of their own (`entry_readers`, and `entry_reader_lists` over `reader_lists` / `reader_list_members`), a list kept by reference so that editing it changes who reads every entry using it. Feed eligibility becomes a rule of the reader: one SQL fragment (`common/entry-audience`) that every social read applies, true for a public entry, and for a `selected` one only for its writer and chosen readers who still follow the writer (approved) with no block either way. Anyone else gets the same answer as for a private entry. Leaderboards and badges keep counting public entries alone. See [Data Model](../data-model.md#public-feed-eligibility) and [Security](../security.md).

## Amendment (2026-11-29): reports and enforcement

Reports are `entry_reports` rows (reporter, entry, reason, note, status, the AI pre-check, timestamps) and every enforcement is a `moderation_actions` row (the admin, the writer, the entry, the action, its reason, deadline or end, timestamps), so both are audited apart from the profile. The restriction in force is also kept on `users` (`sharing_suspended_until`, `sharing_banned_at`), written in the same transaction as its audit row, so the one feed rule (`inFeedFor`) reads it with a key lookup instead of scanning the log on every social read. An admin lifting a suspension or a ban clears those columns and logs a `lift` row with a required note in the same transaction (the owner's answer of 2026-11-29); it never changes an entry's `moderation_status`, so hidden entries stay hidden. See [Data model](../data-model.md#public-feed-eligibility).

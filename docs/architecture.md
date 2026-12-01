# Architecture Overview and ADR Index

How Thoughty is put together, and the architecture decision records (ADRs) that explain why. Entity-level detail is in the [Data Model](./data-model.md); runtime deployment is in the [Deployment Guide](./deployment.md).

## System Architecture at a Glance

Thoughty is a TypeScript-first modular monolith: one NestJS API and one route-driven React single-page application.

- PostgreSQL holds all journal data; S3-compatible object storage holds attachment files.
- Redis, when configured, shares rate-limit counters between API replicas.
- A signed-in browser keeps a WebSocket open to the API (`/api/realtime`) to hear at once about new messages, notifications, comments and likes on public entries, and new entries by the writers it follows; the API replicas pass those events to each other through PostgreSQL `LISTEN`/`NOTIFY` (see [Real-time Updates](#real-time-updates)).
- OpenRouter provides optional AI. SMTP sends account and memoir emails.
- A separate worker process runs the background jobs (see [Background Worker](#background-worker)).
- Users sign in with a local Thoughty account or, in production, with Keycloak single sign-on through the platform's OAuth2 Proxy, which guards only the SSO exchange route. Vault supplies secrets in production.

```mermaid
flowchart TD
    Browser[Browser] --> Web[React SPA / NGINX or Vite]
    Browser -->|/api| API[NestJS API]
    Browser -->|/api/realtime WebSocket| API
    Browser -->|/api/auth/sso| Auth[Keycloak OAuth2 Proxy]
    Auth --> API

    API --> Pg[(PostgreSQL)]
    API <-->|LISTEN / NOTIFY| Pg
    API --> Redis[(Redis rate limits)]
    API --> S3[S3-compatible object storage]
    API --> OpenRouter[OpenRouter]
    API --> OAuth[Google / OneDrive / Dropbox]
    API --> SMTP[SMTP]

    Worker[Background worker] --> Pg
    Worker --> OAuth
    Worker --> SMTP
    Worker --> S3

    Vault[Vault via External Secrets] --> API
    Vault --> Worker
```

## Backend Architecture

`AppModule` registers the global JWT, throttling and feature flag guards, so every request is authenticated (unless its route is marked public), throttled (per account once authenticated, under a ceiling per address; per address otherwise, see [Security](./security.md#abuse-controls)), refused while its feature is switched off ([Feature flags](#feature-flags)), and DTO-validated before a feature module runs a user-scoped query. Validation is one global `ValidationPipe` (`src/common/validation`) that whitelists DTO properties and converts nothing implicitly; every boolean and every number, in a query string, a multipart form or a JSON body, is read from the raw value by `@StrictBoolean()` and `@StrictInt()`, since implicit conversion would turn `"false"` into `true` and `""` into `0` ([Request validation](./development.md#request-validation)). The feature modules live in `thoughty-server/src/modules`:

| Module | Responsibility |
|---|---|
| `auth` | SSO exchange, local and Google sign-in, tokens and sessions, email verification, 2FA, password recovery, account deletion, account activity |
| `entries` | entry CRUD (title, time, mood, feelings), full-text search, revisions, tags, visibility, favorites, pins, archive, reordering, task list ticks and the open tasks across the journal (`GET /api/entries/open-tasks`, `EntryOpenTasksService`, read from the entries with no table of their own), backlinks, highlights, the calendar month (`GET /api/entries/calendar?month=YYYY-MM`: short summaries of a month's entries under the same filters as the list, which share `EntryFilterQueryDto` and `applyEntryListFilters`), the journal list itself (`GET /api/entries`, `EntryListService`: a batch at a time for the infinite scroll, from the start, `after` a batch's `nextCursor`, `before` its `prevCursor`, `from` its own `prevCursor`, or `around` an entry (404 `ENTRY_NOT_FOUND` when the filters leave it out), answered with `total`, `offset` (entries before the batch) and both cursors, null at either end; a cursor is `lead_date_time_index_id` (`entry-list-cursor.ts`), the sort values themselves, compared as one row of ascending values so entries written or deleted between batches neither repeat nor go missing; the entries are found by that key first, then read with their diary and files), a random entry among the list's filters (`GET /api/entries/random`: the list's filters and order plus `excludeId`, answered with the entry's id, date and index, which the journal opens the list around; PostgreSQL picks with `ORDER BY random() LIMIT 1`, so only one row leaves the database; sealed capsules are never picked and `ENTRY_RANDOM_NO_MATCH` (404) says nothing matched), the first entry of a year or month among the list's filters (`GET /api/entries/first`) and an entry by its date and same-day index (`GET /api/entries/by-date`, for cross-references), the comfort reads (`GET /api/entries/comfort-reads?excludeId=`, `EntryComfortReadsService`: up to three of the writer's favorites or entries tagged `gratitude`, `grateful` or `reconnaissance` in any case, picked with `ORDER BY random() LIMIT 3`, with their day, index, title and a plain excerpt; never a sealed capsule or `excludeId`, and an empty list when none qualify; the web asks for them after the composer saves a very-low-mood entry. A route of its own because the list filters combine with AND, so favorites *or* a tag is not one query, and `random` gives one ID per call without text, which would take several calls that can repeat an entry), the reader (`GET /api/entries/reader`: the list's filters with an optional day `date` or month `month` and `entryId`, answered with the entry whole and its oldest-first neighbours `previousId`/`nextId`, its `position` and the `total`; `LAG`, `LEAD`, `ROW_NUMBER` and `COUNT(*)` windows over the matches in book order find them in one query, because the list's pages follow its own order (pins, relevance) and could not give an entry's chronological neighbours without reading every page; sealed capsules are left out of the reading, and `ENTRY_READER_NO_MATCH` / `ENTRY_READER_NOT_FOUND` (404) say nothing matched or the entry is not among them), a conversation with the AI about the entries of the list's filters (`POST /api/entries/chat`, `EntryChatController` and `EntryChatService`: the list's filters, its day `date` and a `dateFrom`/`dateTo` range in the query, the conversation in the body; the newest 50 matches with `COUNT(*) OVER ()` for the `total`, cut to a character budget and numbered oldest first, sent through the AI module's `AiEntriesChatService` with the chat model; answered with the `reply`, the `entries` read with their `ref`, and the refs it `cited`, nothing stored; sealed capsules and locked entries are left out, and `ENTRY_CHAT_NO_MATCH` (404) says nothing matched), delete-all |
| `recycle-bin` | deleted entries kept for 30 days: list, restore, delete forever, empty, and the hourly purge |
| `diaries` | diary containers, ordering, default diary, writing goals, default entry templates, moving entries when a diary is deleted (each co-writer's to their own default diary first), and each diary's `coWriterCount` |
| `shared-diaries` | diaries shared with co-writers ([ADR 0026](./adr/0026-shared-diaries.md)), behind `sharedDiaries`: `DiaryMembersController` (`GET /api/diaries/shared`, `GET`/`PUT`/`DELETE /api/diaries/:diaryId/members[/:userId]`, `DELETE /api/diaries/:diaryId/membership`) and `DiaryMembersService` (inviting a mutual follower, at most `SHARED_DIARY_MEMBER_LIMIT` (20) writers with the invites, removing, leaving), `DiaryInvitesController` (`/api/diary-invites`: list, accept, decline); `shared-diary-departure.ts` (handing a departing co-writer's entries to the owner, returning co-writers' entries when a diary or an account goes, parting blocked writers); `SharedDiaryAccessService`, which every entry service that reads through a shared diary uses (the journal list of a shared diary, entry by id, edit, tasks, favorite, archive, delete, history, the recycle bin, attachments), over the SQL rule in `common/shared-diaries` (`entryAccessSql`); the data download's `sharedDiaries` (`shared-diaries-download.ts`) |
| `saved-searches` | named journal filter combinations with their diary scope: list, save, rename, delete, at most 50 per writer |
| `composer-drafts` | the new entry still being written, one per writer (`GET`/`PUT`/`DELETE /api/composer-draft`, `ComposerDraftsService`): each save and discard names the revision it was written on and is one statement, so a device behind is refused (`COMPOSER_DRAFT_CONFLICT`); in the data download and gone with the account |
| `life-eras` | named date ranges of the writer's life: list, add, change, delete, at most 100 per writer; the journal's `eraId` filter lives in the entries module's `applyEntryListFilters`, era chapters in `buildBook`, and `books` and `memoir` read eras through `LifeErasService` |
| `calendar` | imported calendars: `parseIcs` (`ics-parser.ts`) reads a `.ics` file's events (zones, all-day days, durations, and how repeating ones repeat: `parseRrule` in `calendar-recurrence.ts`; rules it cannot read are counted and left out), `CalendarService` upserts them by UID under a per-writer advisory lock (at most 10,000), lists a day's events in the writer's zone (`GET /api/calendar/events?date=&timeZone=`; a repeating event's occurrence that day is worked out by `occurrenceOn` in `calendar-occurrences.ts` from `repeatDays`) or several days' at once for the journal (`GET /api/calendar/days?dates=&timeZone=`, up to 200 days: one query finds the one-off events on any of them, with the days each falls on, by the same SQL condition as a single day), sums them up (`GET /api/calendar`) and removes them (`DELETE /api/calendar`) |
| `people` | people mentioned with `@handle`: list with counts, rename, notes, groups (spelled once per writer by `person-groups.ts`) and dates (a birthday and any anniversaries in `person_dates`, checked in `person-dates.ts`; Highlights reads the day's people through `PersonDatesService` in `PersonDatesModule`, imported by the entries module), merge, delete, at most 1,000 per writer; mentions are parsed and linked on every entry save by `EntryMentionsService` in the entries module (composer, edits and both imports), and the journal's `personId` filter lives in `applyEntryListFilters` |
| `attachments` | upload validation, object storage, audio transcription, and keeping the transcript the writer's device made of a recording in a diary set to their own model (`LocalTranscriptService`, `PUT /api/attachments/{id}/transcript`); `sendAttachmentFile` (`attachment-file-response.ts`) streams a stored file with its safe headers and byte ranges for both the owner's file route and a share link's |
| `share-links` | private share links ([ADR 0024](./adr/0024-private-share-links.md)): `ShareLinksService` makes, lists and revokes the writer's links (`/api/share-links`, at most 100 unexpired), and `SharedContentService` answers the public `GET /api/shared/:token…` routes for a reader without an account (the entry, a book version's file, the entry's own attachments), counting views, with one `404` for every refusal; `sharedResponseHeaders` (an Express middleware `configureApp` mounts on `/api/shared`) sets their private link headers before any guard, pipe or filter runs |
| `access-tokens` | personal access tokens and the public API: `AccessTokensService` makes (shown once, hash kept), lists and revokes a writer's tokens (`/api/access-tokens`, a session's routes, at most 10), and authenticates the `Authorization: Bearer thy_…` of a public API request for `AccessTokenGuard`; `PublicApiService` answers `/api/v1` (`GET diaries`, `GET entries`, `POST entries`) on the journal's own `EntriesService`, as the token's writer and within its scopes ([Security](./security.md#authentication-and-sessions)) |
| `ai` | OpenRouter credentials and usage, tag suggestions, inspiration, rephrasing, summaries, chat, semantic search, duplicates, tag organization, writing insights. Every call gets its key from `resolveOpenRouterCredential`, which refuses a writer an admin turned AI off for (`403 AI_ACCESS_DISABLED`, the auto-tagging on save and the statistics' unasked journal reading leaving AI out instead), and its model from `resolveAiModel` (the writer's model for the task, else their overall one, else `AiModelDefaultsService`: the admin's override with a 30-second cache, else the environment; the tasks are `ai-tasks.ts`). Each call records its usage through `AiUsageService` with an `AiUsageContext` (the writer, the key's source and the task), so `ai_usage_events` says which task spent what; the moderation pre-check (`moderation`) records its own for no writer |
| `stats` | statistics, heatmap, writing goal progress, daily writing streak, mood stats (with the tags beside good and low moods), the words used most this month, connections graph, writing-tendency analysis |
| `review` | year in review: totals, rhythm, themes, highlights, moods, and the on-request AI mood arc |
| `io` | import and export formats, TXT format settings, Day One, Journey, daily-notes (Obsidian, Logseq) and Google Keep (Takeout) imports parsed in the browser ([ADR 0020](./adr/0020-browser-side-app-imports-and-streamed-archives.md)), reading notes taken on a PDF or EPUB read in the browser (saved through the same app-import route), the streamed Markdown folder export |
| `books` | book composition, covers, previews, saved versions; `BookEntrySourceService` selects entries from the journal, a saved search (through `saved-searches` and the entry list filters of `entries`) or hand-picked IDs |
| `cloud-sync` | provider connections, file browsing, schedules, queued jobs |
| `config` | user preferences and profile, encrypted settings, data export, the feature-flag endpoint (`GET /api/config/feature-flags`; the flags themselves are `src/common/feature-flags`) |
| `feature-requests` | community idea board and votes |
| `contact` | the public Contact page form (`POST /api/contact`, `ContactService`): checks the bot-trap field, then emails the message as plain text to `CONTACT_EMAIL` through the auth module's `EmailService` (`sendPlainTextEmail`, the visitor as reply-to); nothing is stored |
| `social` | public feed (its topics and word search), follows of writers and topics, comments and their controls (who may comment, hidden and pinned comments), likes, saved entries, notifications (comments, likes, new followers and follow requests, read from those tables, and unread messages, one per conversation, read from `messages` and `conversation_members`; `notification_reads` keeps when they were last opened), leaderboard, achievements (karma and badges) |
| `audiences` | entries shared with selected people: `EntryAudienceService` checks and stores who an entry is for (`plan` before the entry is saved, `apply` after; called by `EntriesCommandService` for a new entry, an edit, the visibility switch and bulk changes) and shows its writer who that is (`GET /api/entries/:id/audience`); `ReaderListsService` keeps the writer's lists of approved followers (`/api/reader-lists`, at most 50). The rule every social read applies, `audienceIncludes` / `inFeedFor`, is SQL in `src/common/entry-audience`, so `social`, `messages`, `realtime` and `audiences` share it without importing one another |
| `moderation` | reporting a shared entry (`POST /api/entries/:entryId/report`, `ReportsService`: the shared read rule through `findFeedVisibleEntry`, one report per reader and entry); the AI pre-check (`moderation-precheck.ts`: the shared key and the `moderation` task's model from `AiModelDefaultsService` only, through `requestOpenRouterCompletion` in `ai/openrouter-chat.ts`, the entry as untrusted data) run by `ModerationQueueService` from the worker, which also hides an entry still shared after its deadline (`HIDE_OVERDUE_SQL`); the admins' queue and decisions (`/api/admin/moderation/*`, `AdminModerationController` behind `AdminGuard`, `AdminModerationService`: `OPEN_CASES_SQL`, `planActions`, one transaction per decision writing the `moderation_actions` audit log; the restricted writers and lifting one, `RestrictedWritersService`, which clears the restriction and logs `lift` in one transaction); the admin role from the command line (`admin-role.ts`, `scripts/set-admin.ts`); the data download's `moderation` (`moderation-download.ts`). The sharing restriction itself (`sharingRestricted`, `assertMayShare`) lives in `common/entry-audience`, beside the read rule it joins |
| `shared-ai-chats` | an entry's AI chat shared under the entry: `SharedAiChatsService` (`GET`, `PUT`, `DELETE /api/ai/chat/:entryId/share`) snapshots the writer's chat from `ai_chat_histories` into `shared_ai_chats` (only for their own entry that is shared, `400 AI_CHAT_ENTRY_PRIVATE`; `403 SHARING_RESTRICTED`), replaces it on update and deletes it, with its likes and comments, on unshare; `SharedAiChatSocialService` (`/api/entries/:entryId/ai-chat`, its `like` and `comments`) lets the entry's readers read, like and comment on it under the entry's comment policy. Both are behind `publicSharing`. Every reader route goes through `findReadableSharedChat`, which is `findFeedVisibleEntry` (the shared rule, `inFeedFor`) and then the chat (`404 AI_CHAT_NOT_SHARED`): the chat has the entry's audience at each request, never a copy of it. Reporting it (`POST /api/entries/:entryId/ai-chat/report`) is `moderation`'s, and its data download `collectSharedAiChatsForDownload` |
| `admin` | the Admin area's AI pages, every route behind `AdminGuard` (`/api/admin/ai/*`, `AdminAiController`): each task's model (`AdminAiModelsService`: the overrides in `app_settings` and their `ai_model_set` / `ai_model_clear` rows in `admin_actions`, one transaction each, then this replica's cache dropped), AI usage over 7, 30 or 90 days (`AdminAiUsageService`, sums of `ai_usage_events` per model, per task, per key and for the top 20 writers by username and id), and AI access per writer (`AdminAiAccessService`: the writer's `aiAccessDisabledAt` setting, its `ai_disable` / `ai_enable` row with the admin's note and the writer's bell notice in one transaction); the data download's `aiAccess` (`ai-access-download.ts`). Moderation, also under the web's **Admin** menu, stays in `moderation` |
| `messages` | one-to-one conversations between writers who follow each other (`ConversationsController`, `/api/conversations`; `ConversationsService` reads and writes with SQL in `conversations.sql.ts`): the list, the unread count, opening the conversation with a writer, a page of messages, sending (optionally sharing one of the sender's public entries, `messages.entry_id`, shown to the reader only while the feed would show it to them), marking read, and deleting a message or the whole conversation for the reader alone (`message_deletions`, `conversation_members.deleted_up_to_message_id`; a message no writer still has is deleted for good). Who may write is checked on every send (both follows approved, no block either way); a conversation stays readable after a follow ends and is hidden while either writer has blocked the other or the other's account is deleted. Group conversations (`GroupConversationsController`, `GroupConversationsService`): made by a writer with at least 2 of their mutual followers and a first message, renamed and grown only by their creator up to `GROUP_MEMBER_LIMIT` (20) writers, left by any member; inside a group, writers blocked either way are hidden from each other (`shownToReader` in `conversations.sql.ts`). Message requests (`MessageRequestsController`, registered first so `requests` is not read as a conversation id, `MessageRequestsService`, SQL in `message-requests.sql.ts`): the switch, writing to any writer (in the conversation while they follow each other, otherwise as a request when the other writer takes them and can be seen in the feed), the Requests list, accepting and declining; `FollowsService` makes a request ordinary once the two follow each other (`SETTLE_MESSAGE_REQUESTS_SQL`). The rows, summaries, message insert and deleting for the reader the services share are in `conversation-rows.ts` |
| `realtime` | the real-time socket (`/api/realtime`, [Real-time Updates](#real-time-updates)): `RealtimeGateway` takes the HTTP server's upgrades with `ws` and keeps the open sockets, `RealtimeAuthService` checks each upgrade (origin, access token, revocations, account), `RealtimeNotifyBridge` is the replica's own `LISTEN` connection, `RealtimeAudienceService` finds which of the replica's writers an event about a public entry or its author concerns; events are sent with the plain functions of `src/common/realtime` (`notifyConversationMembers`, `notifySessionsEnded`, `notifyRealtime`), which the messages, auth, social and entries services call |
| `account-purge` | permanent deletion of deleted accounts after the grace period, expired sign-up requests and account activity older than a year |
| `memoir` | guided memoir: question catalogue (a year of questions and themed chapters a writer adds; the public `GET /api/memoir/questions`, `MemoirQuestionsController`, lists it for the question page), program settings and chosen themes, answers as entries, photo prompts (`POST /api/memoir/photo-answers`: an old photo and its story as an entry, the photo placed in the text), skipping or setting aside this week's question (`POST /api/memoir/skip`, `POST /api/memoir/snooze`), interview mode (`POST /api/memoir/follow-ups`, `MemoirFollowUpsService` with `AiMemoirFollowUpsService`: AI follow-up questions for an answer being written, nothing kept), weekly delivery and email |
| `opt-in-email` | what the opt-in emails share: the setting table's columns (`OptInEmailSetting`, one table per email), the settings service (`get`/`update`, validating the zone and the diary), the delivery base (`OptInEmailDeliveryService`: claim due rows, one email per writer and schedule period, verified addresses of live accounts, language, unsubscribe links, ID-only logs), the daily schedule (`dailySchedule`, `nextDailySend`), the worker loop base, the email layout (HTML and plain text, entry cards of at most 200 characters), the recap emails' count, tag and mood lines in both languages (`writing-summary-lines.ts`), the signed unsubscribe token carrying the email's kind, and the public `POST /api/email-unsubscribe` that turns off whichever email a token names |
| `on-this-day-email` | the opt-in "On this day" email: its setting (`GET`/`PUT /api/on-this-day-email`), its own one-click unsubscribe route (kept for the links already sent), and the daily delivery, which reads past entries through `EntriesQueryService.findOnThisDay` (the query Highlights uses) and schedules in the writer's zone with `common/utils/time-zone.util.ts` (shared with the memoir) |
| `monthly-recap-email` | the opt-in monthly recap: its setting (`GET`/`PUT /api/monthly-recap-email`) and the delivery on the 1st of the writer's month, which counts the month just ended with `YearReviewService.loadEntries` and `summarizeWriting` (the review module's counts, top tags and recorded-mood average), and picks one memory of that month in an earlier year with `EntriesQueryService.findMonthMemory` |
| `writing-reminder-email` | the opt-in writing reminder: its setting (`GET`/`PUT /api/writing-reminder-email`) and the daily delivery at the writer's hour, which asks `StatsStreakService.getStreak` (exported by `StatsModule`) whether the writer's day already has an entry, sending nothing then, and otherwise reports the streak an entry today carries on; also the diaries' own hours (`GET /api/writing-reminder-email/diaries`, `PUT /api/writing-reminder-email/diaries/{diaryId}`, `DiaryWritingReminderService`, which keeps the account reminder's zone and moves the diaries' rows when it changes) and their delivery (`DiaryWritingReminderDeliveryService`, the same `OptInEmailDeliveryService` keyed by `diary_id`). Both deliveries also reach the writer's devices through `WritingReminderPushChannel` (`writing-reminder-push.ts`, the base's companion channel: the notification's words, its time to live until the writer's midnight), and the account reminder's rows are due while the email is on or the writer has a device (`HAS_PUSH_DEVICE_SQL`) |
| `push-notifications` | web push for the writing reminder: the writer's devices (`GET`/`POST /api/push-subscriptions`, `DELETE /api/push-subscriptions/:id`, `PushDevicesService`: one `push_subscriptions` row per endpoint, known push services only, `push-endpoint.ts`; the browser and system names from `currentClientSoftware()`; each device's `endpointHash` so a browser can find itself), sending to them (`PushDeliveryService`, deleting a device on 404 or 410), the `web-push` library behind `WebPushSender` (VAPID keys from `WEB_PUSH_*`, loaded with a dynamic import on the first send, as it is an ES module), and the data download's `writingReminderDevices` (`push-download.ts`) |
| `year-review-email` | the opt-in year in review email: its setting (`GET`/`PUT /api/year-review-email`) and the delivery on January 1 of the writer's year, which counts the year just ended with `YearReviewService.loadYearEntries` (locked entries left out) and the shared `summarizeWriting` (also used by the monthly recap), adds the longest streak and busiest month, and renders the counts with the recap emails' shared lines (`writing-summary-lines.ts` in `opt-in-email`) |
| `time-capsules` | sealing a new entry as a time capsule (`TimeCapsuleService.createSealed`, from `POST /api/entries` with `seal`; the schedule in `time-capsule-schedule.ts` reads the writer's day and hour with the time-zone utils), opening it early (`POST /api/entries/:id/unseal`) or on time (the worker's `TimeCapsuleDeliveryService` and the capsule email), the sealed copy given back to exports and the data download (`reveal`), and the capsules opened lately that Highlights shows; `assertEntryNotSealed` guards the writes, AI and attachment reads that refuse a sealed entry |
| `reread-reminders` | asking to reread an entry on a day (`PUT`/`DELETE /api/entries/:id/reread-reminder`, `RereadReminderService`, the day window in `reread-reminder-dates.ts`, shared with the time capsules' tomorrow-to-50-years rule) and the due reminders Highlights shows (`RereadReminderService.findDue`, read by `EntriesQueryService.getHighlights` with the writer's `today`, which On This Day and `currentDate` go by too; see [The writer's day](./development.md#the-writers-day)) |
| `content-lock` | the PIN lock: the PIN (`ContentPinService`: bcrypt, wrong tries counted under a row lock with a growing lockout, change, reset and removal with a proof, the emailed code through `TwoFactorService`), the unlocks (`ContentUnlockService`, `content_unlocks`), `ContentUnlockMiddleware`, which reads `X-Content-Unlock` before any guard and runs the request with what it unlocks, and locking an entry or a diary (`PATCH /api/entries/:id/lock`, `PATCH /api/diaries/:id/lock`, `ContentLocksService`). The read side is `src/common/content-lock`: the request's access in an `AsyncLocalStorage` (`isContentUnlocked`, locked outside a request and in `runWithoutUnlock`), and the helpers every query uses (`readableEntrySql`, `hideLockedEntries`, `readableEntryWhere`, `isEntryWithheld`, `assertEntryUnlocked`, `423 CONTENT_LOCKED`); `toEntryResponse` withholds a locked entry itself |
| `metrics` | Prometheus metrics, including the north-star metric and sign-up funnel as account counts ([Operations](./operations.md#north-star-metric-and-sign-up-funnel)); the health endpoint is `HealthController` in `AppModule` |

Cross-cutting runtime code goes in `src/common`, entities and migrations in `src/database`, and operational scripts in `thoughty-server/scripts`.

Modules that outgrow one service split it by responsibility, and source files stay under 500 lines. In `auth`, `SignUpService` runs registration (verify-first wherever email can be sent: it records the request, emails the link or, for an address with an account, a notice, and creates the account from the link; `SignUpController` holds its two routes); `AuthService` signs users in (registration at once where no mail server is configured outside production, password login and its two-factor step, Google and Keycloak sign-in); `ProviderAccountService` finds the account of a Google or Keycloak identity by its subject, else links the account with its verified address (taking over one whose address was never verified), else creates one with a free username and its default diary; `IdentityVerificationService` verifies Google ID tokens and Keycloak access tokens against the providers' keys; `AuthSessionService` issues, rotates, lists and revokes refresh-token sessions; `PasswordService` changes and resets passwords; `AccountService` reads and deletes the user's own account; and `AccountActivityService` (`auth/account-activity`) records and lists the account's sign-ins and security changes and sends the new-browser sign-in email. `ClientSoftwareMiddleware` runs on every request and keeps the browser and system names of its `User-Agent` in an `AsyncLocalStorage` (`currentClientSoftware()`), so the services and controllers that record an event (`AuthSessionService`, `AuthService`, `TwoFactorService`, `PasswordService`, the PIN, share link, export and data download controllers) pass only the account and the kind. In `entries`, the `EntriesService` facade routes reads to `EntriesQueryService` (the list and its search, dates, tag usage, highlights, revisions) and `EntryLookupService` (the first entry of a year or month, an entry by date or id with the page that shows it, backlinks), and writes to `EntriesCommandService` ([ADR 0005](./adr/0005-selective-cqrs-in-entry-domain.md)). The entries DTOs are one file per concern in `entries/dto` (writes, bulk operations, tags, queries, responses), re-exported by `entries.dto.ts`. Every response that carries an entry (the list, highlights, the entry found by date or id, and the `entry` each edit, task tick, visibility, favorite, archive and pin answers with) builds it with `toEntryResponse` (`entries/entry-response.mapper.ts`), the snake_case `EntryResponseDto`, never the TypeORM entity. The revision history answers `EntryRevisionResponseDto` (`toEntryRevisionResponse`), without the owner's id, and an attachment upload or link answers `AttachmentRecordResponseDto` (`toAttachmentRecordResponse`). Actions that return no data answer `SuccessResponseDto` (`{ success }`) or, for the password, email verification and account deletion steps, `SuccessMessageResponseDto` (`src/common/dto`). In `src/common/utils`, `file-converter.util.ts` re-exports the journal file formats, one module each (`file-converter-text`, `-markdown`, `-json`, `-csv`, with the TXT format settings in `-format` and the shared entry shape in `-entry`), and `book-converter.util.ts` builds books and re-exports the book model (`book-model.util.ts`) and its Markdown and HTML renderers (`book-render.util.ts`); `book-pages.util.ts` holds the limits, normalization and Markdown escaping of the book's own pages (dedication, epigraph) and the closing page's lines (`bookClosingPageLines`). `book-language.util.ts` is the one dictionary of the words a book or journal document writes itself, in English and French (`bookCopy`), with its dates, month headings and entry counts formatted through `Intl` for the language (`formatBookDate`, `formatBookMonth`, `formatBookEntryCount`, which swap the narrow no-break space `Intl` uses for a no-break space the PDF's standard fonts can draw); `BooksService` and `IoService` read the writer's `language` setting through `ConfigService` (`resolveBookLanguage`), `buildBook` and `buildJournalDocument` keep it on the `Book`, and every renderer takes its words from it. The PDF names those pages and its table of contents with named destinations (`BOOK_PDF_DESTINATIONS` in `book-pdf.util.ts`: `dedication`, `epigraph`, `contents`, `about`), which the web's book preview reads for its **Go to** list (`readSections` in `BookPreview/bookPdf.ts`) beside the chapters from the outline. Inline images (`![alt](attachment:<id>)`) are parsed by `inline-image.util.ts`; `book-inline-image.util.ts` cuts an entry around the pictures a book or document embeds for the Markdown, HTML, EPUB and PDF renderers, and `hydrateBookImages` (`book-image.util.ts`) loads their data within the image budgets for books and the PDF, HTML and EPUB exports. `EntryInlineImagesService` (`entries`) keeps the references of a saved entry to its own attachments and resolves the file names an app import sends.

### Background Worker

`thoughty-server/src/cloud-sync-worker.ts` boots `AppModule` as a Nest application context without HTTP and starts its loops, which API replicas never run. The worker stays at one replica ([ADR 0006](./adr/0006-database-backed-cloud-sync-worker.md)). Manual uploads, downloads, and "sync now" run inline in the API request, not through the queue.

| Service | Interval | Work |
|---|---|---|
| `CloudSyncWorkerService` | jobs every 5 s, schedules every 60 s | turns due sync schedules (stored in `settings`) into `cloud_sync_jobs` rows, claims them with `FOR UPDATE SKIP LOCKED`, runs the sync, retries, and recovers stale jobs; nothing while the `cloudSync` flag is off, so due schedules and queued jobs wait |
| `MemoirDeliveryWorkerService` | every 60 s | moves due `memoir_programs` to their next question (a question set aside with **Not this week** whose day has come in the writer's zone first) and sends the weekly email |
| `OnThisDayDeliveryWorkerService` | every 60 s | (the opt-in email loops extend `OptInEmailWorkerService` and `OptInEmailDeliveryService`) claims due `on_this_day_emails` rows (`next_send_at <= now`, partial index on enabled rows) in batches of 50 with `FOR UPDATE SKIP LOCKED`, moves each to the next local day (`nextDailySend`, DST-aware through `zonedTimeToUtc`: a skipped hour lands after the jump, a repeated one on its first occurrence, in every zone), and, when the writer has past-year entries for the local day (`EntriesQueryService.findOnThisDay`, the Highlights query) and a verified address on a live account, writes `last_sent_on` in the same transaction and sends the email after the commit, so overlapping runs or a moved hour never send a day twice |
| `MonthlyRecapDeliveryWorkerService` | every 60 s | the same claim on `monthly_recap_emails`, moving each row to the 1st of the next local month (`nextMonthlySend`, DST-aware); when the month just ended has entries or a memory from an earlier year, and the writer has not had an email this local month, it writes `last_sent_on` and sends the recap after the commit |
| `YearReviewDeliveryWorkerService` | every 60 s | the same claim on `year_review_emails`, moving each row to January 1 of the next local year (`nextYearlySend`, DST-aware); when the year just ended has entries and the writer has not had an email this local year, it writes `last_sent_on` and sends it after the commit |
| `WritingReminderDeliveryWorkerService` | every 60 s | the same claim on `writing_reminder_emails` (rows whose email is on, or whose writer has a device in `push_subscriptions`; plain index on `next_send_at`), moving each row to the next local day (`nextDailySend`); when the writer's local day has no entry yet in the chosen diary (or any diary) and they have not had a reminder that day, it writes `last_sent_on` and, after the commit, sends the email (if on, to a verified address) and the notification to each device (if any, and the server has VAPID keys), each on its own (a chosen diary with its own hour is skipped); then the same claim on `diary_writing_reminders`, one row per diary, sending when that diary has no entry yet that local day, by email and to the devices |
| `TimeCapsuleDeliveryWorkerService` | every 60 s | (extends `OptInEmailWorkerService`) claims due `time_capsules` (`open_at <= now`, still sealed, entry outside the recycle bin, live account; partial index `idx_time_capsules_due`) with `FOR UPDATE SKIP LOCKED`, opens each in the same transaction (`TimeCapsuleService.openCapsule`), and after the commit emails each once to a verified address with the shared email layout, without an unsubscribe link |
| `RecycleBinPurgeWorkerService` | hourly | hard-deletes entries in the recycle bin for over 30 days and removes their files |
| `AccountPurgeWorkerService` | hourly | deletes the sign-up requests whose link expired, then permanently deletes accounts deleted more than `ACCOUNT_PURGE_AFTER_DAYS` (default 30) ago: their stored files, then the user row and everything that cascades from it |
| `ModerationWorkerService` | every 60 s | pre-checks up to 20 reports waiting for the AI (`ai_status = 'pending'`; `not_checked` when the `ai` flag is off, the entry's diary keeps it from AI or the provider fails), then settles up to 100 passed deadlines of requests to make an entry private (`FOR UPDATE SKIP LOCKED`), hiding each entry still shared and logging `auto_hide` for its writer's bell |

### Feature Flags

Four runtime flags switch a feature off without a redeploy ([ADR 0017](./adr/0017-feature-flags-and-entitlements.md)). `FeatureFlagsService` (`src/common/feature-flags`, one instance per process through the global `FeatureFlagsModule`) starts from the defaults (every flag on), applies `FEATURE_FLAGS` (`ai=false,cloudSync=false`, read on every call), then the provider at `FEATURE_FLAG_PROVIDER_URL` when one is set: its answer is kept for `FEATURE_FLAG_CACHE_TTL_MS` (60 s by default), asked once at a time, with a 3 s timeout; when the provider fails, the flags it last gave stay (the defaults before any) and it is asked again after the same delay. A flag the answer leaves out is on. `FEATURE_FLAG_PROVIDER` says how the provider answers: `json` (the default), a document `{"flags": {"ai": false}}` or a flat map, with an optional bearer `FEATURE_FLAG_PROVIDER_TOKEN`; or `unleash`, Unleash's client API (`unleash-feature-flags.ts`: `GET <url>/client/features` with the bare token, `UNLEASH-APPNAME` and `UNLEASH-INSTANCEID`), where each toggle named after a flag sets it, on when enabled with no strategy or one that is on for everyone (standard, or a gradual rollout at 100%, without constraints or segments), and toggles of other names are ignored. Production runs Unleash in the cluster ([Operations › Unleash](./operations.md#unleash)); the token is never logged.

Routes take `@RequireFeature(flag)`, on a controller or a handler; the global `FeatureFlagGuard`, registered after the JWT and throttling guards (so a stranger still gets `401`), refuses them with `503 FEATURE_DISABLED`, and the decorator documents that answer, naming the flag in its description. The web e2e mock API reads that answer back from `openapi.json` to refuse the same routes, and `src/feature-flag-routes.spec.ts` fails when the exported document and the decorators disagree. Services that act outside a guarded route call `isEnabled` or `assertEnabled` themselves.

| Flag | Refused while off | Kept working | Elsewhere |
|---|---|---|---|
| `ai` | every `/api/ai` route but reading and removing the personal key (`GET`/`DELETE /api/ai/credentials`), audio transcription and keeping a transcript the writer's device made (`PUT /api/attachments/{id}/transcript`), the year's AI mood reading (`POST /api/review/mood`), the weekly reflection (`POST /api/review/week`), writing tendencies (`POST /api/stats/personality-analysis`) | the stored key, models and transcripts; the saved mood arc and weekly reflection | auto-tagging on save adds no tag; a book's AI narrative or chapter framing answers `FEATURE_DISABLED` (a plain book still works) |
| `bookConverter` | every `/api/books` route | saved versions and their private links (governed by `publicSharing`) | |
| `cloudSync` | every `/api/cloud-sync` route but `POST /disconnect` | connections, schedules, queued jobs | the worker neither turns due schedules into jobs nor runs queued ones; they run once the flag is back |
| `sharedDiaries` | every `/api/diaries/:diaryId/members`, `/api/diaries/:diaryId/membership`, `/api/diaries/shared` and `/api/diary-invites` route | the memberships | every writer reaches only their own entries again: a shared diary's list, entry routes, bin and files answer as for any other writer's (`SharedDiaryAccessService`); nothing is lost |
| `publicSharing` | the feed, comments and their controls, likes, saves, sharing an entry's AI chat under it and everything readers do with it, follows (of writers and topics) and leaderboard; messages, one to one, in groups and message requests (`/api/conversations`), and their real-time socket (`/api/realtime` answers `503`, and the sockets open are closed with `4503` at the next heartbeat); making a private link (`POST /api/share-links`); the reader's side of every link (`/api/shared/…`) | listing and revoking one's own links; achievements | nothing becomes public (below) |

While `publicSharing` is off nothing becomes public: a new public entry, a private entry changed to public (`PUT /api/entries/:id`, `PATCH …/visibility`) and making entries public in bulk answer `503 FEATURE_DISABLED` (`entries/entry-publishing.ts`), and an import saves every entry private. An entry already public keeps its stored visibility, can be edited as it is or made private, and is simply shown to no one while the flag is off; links keep their expiry and views, and both come back as they were once the flag is on. Diary and settings defaults stay as saved.

The web loads the flags once for the signed-in app (`FeatureFlagsProvider`, mounted in `App.tsx`: TanStack Query, `staleTime` one minute, again when the window regains focus), and `useFeatureFlag(name)` reads them anywhere below it. While they load, when the request fails, or outside the provider (unit tests), every flag reads as on (`FEATURE_FLAG_DEFAULTS`, the API's documented default), so a feature never flashes off; a failed refetch keeps the flags last read. A switched-off feature is hidden where it would be offered, with `FeatureOffNote` (or `FeatureOffSection` in the profile) saying it is off for now and that nothing was lost: AI buttons and panels, the meaning search (a meaning search goes back to words), the book route of Import/Export and the memoir's, person's and bulk **Make a book**, the cloud sync sections (no cloud request is sent), the feed (its navigation item and page), making a private link (the dialog still lists and revokes links), and every choice that would make an entry or a diary default public (new entries are saved private). The reader's page of a link says "Sharing is paused" for `FEATURE_DISABLED`, the same for every token. Hiding is only for the writer: the API enforces each flag itself.

### Real-time Updates

A signed-in writer's browser opens one WebSocket to `/api/realtime` while public sharing is on ([ADR 0025](./adr/0025-realtime-socket-with-postgres-notify.md)), and the API tells it when one of their conversations changed, `{"type":"conversation","conversationId":N}`; when their notifications did, `{"type":"activity"}`; when the comments or likes of an entry in their feed they wrote or commented on did (or of the AI chat shared under it, which they commented on, or which its writer shared, updated or unshared), `{"type":"entry","entryId":N}`; when a writer they follow published an entry the feed shows them (public, or shared with them), `{"type":"feed"}`; or `{"type":"resync"}` after the replica missed events. The push never carries a message, an entry, a name or a count, and `feed` not even who published. The browser reads what changed through the same REST routes as before, so every visibility rule (blocks and mutes, moderation, followers by approval, deletions, requests, the `publicSharing` flag) stays in the services that answer them, and the push only replaces the wait for the next poll.

- **Who is told.** `insertMessage` (`messages/conversation-rows.ts`), the one place every message is written (one to one, a group's first message, a message request), calls `notifyConversationMembers` in its transaction, so a message's push leaves only when it commits. The members are read in the same statement: every member, the sender's own other tabs included; a blocked writer's message in a group reaches its members' sockets, and their REST read leaves it out as before. Adding a member and renaming a group tell the members, leaving tells the members left and the leaver, and accepting a request tells both writers. Reading, deleting for oneself and declining tell no one (the writer's other tabs read again when they come to the front, or at the next poll): a decline in particular is never shown to its sender.
- **Public entries.** The social services send their events with `notifyRealtime` (one statement for several events) right after the write, or inside its transaction where there is one (following, pinning), so a push never leaves for a write that failed. `activity` goes to the writer whose bell changed, never for their own doing: the entry's writer for a like on it, taken back, a comment and a comment someone else removed; the comment's writer for a like on it; the followed writer for a follow, a request to follow, an unfollow or a withdrawn request. `entry` goes to an entry for a like on it or one of its comments, a comment posted or removed, hidden or shown, pinned or unpinned, and a change of who may comment. `published` (the author's id and the ids of the entries published, at most 200, `PUBLISHED_ENTRY_IDS_LIMIT`) goes once whenever a save makes entries public or shared with selected people outside the archive: a new one, an edit or the visibility switch from another visibility, a bulk change with at least one entry that changed (`announcePublished` in `entries/entry-publishing.ts`; a sealed time capsule stays private and says nothing). The events about entries name no reader: `NOTIFY` payloads stay a few ids however many follow the author or commented, and each replica, on receiving one, finds which of its own connected writers it concerns with one indexed query over them (`RealtimeAudienceService`; nothing is asked while no one is connected): for `entry`, the entry's writer and, while the feed shows it to them (`inFeedFor` with the commenter as the reader: public or shared with them, visible, unarchived, outside the recycle bin), the writers who commented on it and have no block with its writer; for `published`, the author's approved followers who neither muted them nor have a block with them and whom the feed shows one of the entries named (every such follower for a public entry, the chosen ones for an entry shared with selected people), to whom it sends `feed`. A writer with 10,000 followers costs one `NOTIFY` and one query per replica, not 10,000 of either. A failed lookup loses that push, logged as `Real-time audience lookup failed`, which the slow polling and the next push cover. Other readers of an open entry (who neither wrote nor commented on it) are not told: the client sends nothing but `ping`, so it cannot say which entries it has open ([ADR 0025](./adr/0025-realtime-socket-with-postgres-notify.md)).
- **Across replicas.** `pg_notify` sends the event on the channel `thoughty_realtime`. Each API replica keeps one connection of its own to the primary (`RealtimeNotifyBridge`, `pg.Client` outside the TypeORM pool, `application_name` `thoughty-realtime`) that `LISTEN`s on it and hands each event to the replica's gateway, which writes it to that replica's sockets of the writers named. No other infrastructure is involved; Redis, where configured, only shares the connection rate limit. When the connection is lost the bridge connects again (1 s, doubling up to 30 s), checks it with `SELECT 1` every minute, and once back sends `resync` to every socket, since what was sent meanwhile is gone. The worker process has no HTTP server and opens neither sockets nor the connection.
- **Sessions.** Revoking one session or the others, a password change or reset and account deletion call `notifySessionsEnded`: every replica closes the writer's sockets (`4003`) and refuses, for 24 hours, a socket opened with an access token issued before. The web app then refreshes, which a revoked session cannot do (it is signed out), and the session still signed in opens a socket again with its new token. A socket also closes when its access token expires (`4001`).
- **The browser.** `RealtimeProvider` (`components/Realtime`, around the signed-in layout in `AppShell.tsx`) runs the client (`services/realtime/realtimeClient.ts`) while `publicSharing` is on and the session is online. It offers the access token as a subprotocol, refreshing it first when it expires within 30 seconds or the server said so; it sends `ping` every 30 seconds and drops a connection with no `pong` within 10; it reconnects after a jittered wait doubling from 1 s to a minute (from the shortest again after a connection that lasted 10 s, at once when the browser is back online, within a second with a new token after `4001` and `4003`, after a minute after `4503`). Pushes within 250 ms are read once: the unread count, the list and the conversation's thread (TanStack only reads the queries on screen at once), and the requests when the conversation is not in the list; `resync` (also sent by the client when a socket opens) reads every Messages query again, and the notifications bell reads its count too. Each burst goes to the listeners of `useRealtimeChanges` as `RealtimeChanges` (`resync`, `conversations`, `activity`, `entries`, `feed`): the bell reads its count for `activity`, a conversation or `resync`; an open entry's comments (`useCommentThread`, mounted only while the thread is open) read the thread again for a push naming the entry or `resync`, keeping what shows when that read fails, and the feed reads the entry's like count with `GET /api/entries/feed?entry=N` (`useEntryLikesRefresh`); the feed shows **New entries from writers you follow · Show** (`NewEntriesBanner`, `useNewEntriesOffer`) for `feed` on the Community and Following tabs without a topic, a search or a single entry, and, so that a `feed` push lost while the socket was closed is offered too, after `resync` and on a slow poll (`FEED_NEW_ENTRIES_POLL_MS`, a minute without the socket, five with it, only while the page is in front) when the Following tab's newest entry (`GET /api/entries/feed?scope=following&page=1&limit=1`) is not shown and is newer than the newest one shown (a `resync` that comes before the first page has shown, a page load's own included, is checked once it shows, against it, so the first load offers only an entry published while it loaded). It loads nothing until **Show**, which reads the first page again and moves focus to the feed's heading, so the page never reflows under the reader. While the socket is open, the thread, list, requests, unread count and bell poll every five minutes instead of every 20, 30 and 60 seconds (`useRealtimePollInterval`); polling stays the way back whenever the socket is closed. Quiet mode is unchanged: it only changes how the counts show.
- **Limits and checks**, and what the ingress and the web image's NGINX pass on: [Security](./security.md#real-time-socket) and [Operations](./operations.md#real-time-socket).

## Frontend Architecture

The frontend is one React SPA under `thoughty-web/src`. Its main boundary is the route, not a microfrontend.

```mermaid
flowchart TD
    App[App.tsx] --> Router[BrowserRouter]
    Router --> Query[TanStack Query client, one per session]
    Query --> Shell[AppShell, keyed on the session]
    Shell --> Public[PublicAppLayout and public pages]
    Shell --> Layout[AuthenticatedAppLayout]
    Layout --> Routes[AuthenticatedRoutes]

    Routes --> Journal[JournalRoute]
    Routes --> Feed[FeedRoute]
    Routes --> Memoir[MemoirRoute]
    Routes --> SimpleMemoir[SimpleMemoirRoute]
    Routes --> Stats[StatsRoute]
    Routes --> Review[ReviewRoute]
    Routes --> RecycleBin[RecycleBinRoute]
    Routes --> ImportExport[ImportExportRoute]
    Routes --> Diaries[DiariesRoute]
    Routes --> Tags[TagManagerRoute]
    Routes --> Profile[ProfileRoute]

    Shell --> Hooks[App shell hooks]
    Hooks --> Services[API service factories]
    Services --> Generated[Generated OpenAPI types]
```

- A private share link's page (`/s/<token>`) is not part of this tree: `main.tsx` renders `SharedLinkPage` on its own, lazily, with no `AuthProvider`, router, query client or app chrome, and it calls only `/api/shared/…` with plain `fetch` ([ADR 0024](./adr/0024-private-share-links.md)). The writer's side is `ShareLinkDialog` (`components/ShareLinks`), opened from an entry's More actions and from each saved book version.
- The composer's draft (`components/ComposerDraft`) lives with the composer's state in `useEntryForm`, which the app shell keeps across views: `useComposerDraftSync` writes every change to `localStorage` at once and to `/api/composer-draft` two seconds after typing stops (at once on blur, `visibilitychange` and `pagehide`, at most every three seconds), naming the revision it last saw. On sign-in `planComposerDraft` weighs this device's copy against the server's draft: a copy never sent comes back and is sent, the draft this device saved last comes back silently, and a draft from another device is offered (`ComposerDraftOfferBar`) rather than put in. A `409 COMPOSER_DRAFT_CONFLICT` turns into the same offer, and nothing more is sent until the writer chooses. Publishing discards it at its revision (a save still on its way is undone), sign-out removes the local copies, and `useLeaveWarning` asks before the page closes on text the server does not have yet (and on unsaved changes in the entry editor). A diary's default template is filled in by `useDiaryTemplatePrefill`, also in `useEntryForm`: once the draft is `ready` and no offer waits, it fills an empty composer once per diary picked and per entry saved, from a layout effect so no keystroke can come between the render that found the composer empty and the fill (`diaryDefaultTemplate` resolves the diary's `defaultTemplateId` against the built-in and custom templates, the default diary's for **All diaries**; the built-in ones are built by `getEntryTemplates(raw, config.language)` from `utils/translations.builtInTemplates.ts`), and swaps or clears it only while the fields still match what it left, which includes filling the same template again when a language change gives it another text. While they do, `useComposerDraftSync` is told the template is untouched and treats the composer as holding no draft: nothing is saved, kept on the device or warned about.
- A signed-in writer on a path with no view (`/login` after signing in, say) goes to `landingView` (`useAppShellModel`, from `landingViewFor` in `utils/landingView.ts`): the simple memoir screen (`/memoir/simple`, view `memoirSimple`) while the `memoirSimpleMode` setting is on, the first-run welcome page (`/welcome`, view `welcome`, `components/Welcome`) while the settings say `onboardingDone` is `false` (only an explicit `false`, so settings that could not be read never show it), and the journal otherwise; completing the emailed sign-up link opens the welcome page directly, the account being new. `WelcomeRoute` leaves the page with `replace`, so the back button never returns to it, and the daily journal choice sets the default diary's `defaultTemplateId` through `PUT /api/diaries/:id` before saving the setting; `AppShell` shows the loader until the settings are read, so the journal never flashes first. The presentation page's **Open your journal** goes to the same view. `AuthenticatedAppLayout` draws the simple memoir screen without the menu, quick capture or footer, keeping the skip link, the PIN lock and quiet mode contexts and the toasts.
- The public pages search engines index are localized by path (`LOCALIZED_PUBLIC_VIEWS` in `types/navigation.ts`): `getLocalizedPublicPage` reads the view and the language from `/x` (English) or `/fr/x` (French), `getPublicPathForView(view, language)` builds the address back, and every other path (sign-in, emailed links, the signed-in app) has one address. `useAppRouteState` hands the path's language to `useConfig`, where it wins over the writer's settings and the visitor's choice, and to `useVisitorPreferences`, which keeps it for the pages after it that have none. `PublicAppLayout` sends a reader whose language is not English (`preferredLanguage`: a visitor's pick or browser language, a writer's settings once read) from the English address to theirs with `replace`, adds the `canonical` and `hreflang` links (`usePublicPageLinks`), and turns the visitor switch into a link between the two addresses. Links to these pages take the language being read from `DisplayLanguageContext` (provided by `AppShell`). `sitemap.xml` and `robots.txt` are built from the same list (`utils/searchEngineFiles.ts`), and `.well-known/security.txt` from `utils/securityTxt.ts`, by `scripts/searchEngineFilesPlugin.ts`: answered by the dev and preview servers with their own address, and written into the build with a placeholder that the web NGINX replaces with each request's scheme (`X-Forwarded-Proto`) and host (`sub_filter`), so one image serves any domain.
- The help center is a public page with pages below it: `help` is the one localized view whose path also opens deeper paths (`PUBLIC_VIEWS_WITH_SUBPAGES` in `types/navigation.ts`; `getLocalizedPublicPage` returns their `subpath`, which the language redirect, the language switch, the canonical and `hreflang` links and the sitemap keep). `components/HelpCentre` reads the subpath to show the home, a topic or an article. Its content is typed data in `src/help/<language>/` ([Development](./development.md#help-center)), loaded with a dynamic import per language when the help center opens, so neither the app's bundle nor a reader of the other language carries it; search runs in the browser over that content (`help/search.ts`, accent- and case-insensitive). Its screenshots are WebP files in `public/help-screenshots/`, same-origin under the existing CSP, generated by a Playwright script outside the e2e suite and left out of the service worker's precache (it keeps no `.webp`).
- Route files stay thin. Components render; hooks own shared state, URL parameters, and API calls.
- Redirects in the web app go through `routes/Redirect.tsx`, never React Router's `<Navigate>` (ESLint refuses the import): `<Navigate>` navigates from an effect that runs again only when its target changes, and location updates are transitions React can batch, so a navigation that lands before the redirect's own has been shown brings the page back to the address it left with the same `<Navigate>` still mounted, and the page stays empty. Signing out in a French browser did that: `/journal` redirects to `/`, `/` asks for `/fr/`, and the sign-out's own `navigate('/')` after `POST /api/auth/logout` could land in between. `Redirect` keys `<Navigate>` on the location, so it redirects from every location it is shown at, and renders nothing on the address it would send to, so a redirect to itself cannot loop.
- A page that writes its own address once something has loaded or settled (the journal's person filter and saved search, the year review's year, the open tasks' and recycle bin's page past the end) writes it with `useLateSearchParams` (`hooks/useLateSearchParams.ts`), not React Router's `setSearchParams`. Location updates are transitions, so the page the writer just left stays on screen and its effects keep running a moment longer, and React Router's setter navigates from the address that page rendered: such a late write takes the writer back to it. **Make a book about …** from a person's view did that under load (the journal wrote `person=1` back after the book converter's address was pushed). `useLateSearchParams` writes only while the history is still at the address its render read, and returns false otherwise. Effects that sync the address with state must also do nothing when React runs them again on values they already handled (Strict Mode's check in development): `usePersonFilterRoute`'s second run used to read the person it had just given the filter as the writer clearing it, and dropped `person` from the address.
- The selected diary is state (`useDiaries`' `currentDiaryId`), which the tabs, the composer's Save, the diary's template, inspiration and the list all read, and the address carries it (`?diary=`). Picking a tab (`handleDiaryChange` in `hooks/useAppShellRouting.ts`) sets the state at once and the address through `navigate`, a transition, so for a few renders the address still names the diary left. The route-to-diary effect in `hooks/useAppShellEffects.ts` therefore follows only a new address (a link, Back, a bookmark), never an address it already followed: comparing the address with the state put the diary left back until the navigation landed, and a **Save** pressed then saved the entry into it (seen once in a full Playwright run). Code that sets the diary and writes its address the same way (the permalink reset in `useEntryNavigation`) relies on this too.
- Server state goes through TanStack Query. The journal list is an infinite query (`useJournalList`): each page of the query is a batch of `GET /api/entries` (20 entries, a meaning search's 50 matches in one), started from the start, `around` the entry a jump opens, then `after` the last batch's `nextCursor` and `before` the first batch's `prevCursor`. A jump's anchor belongs to the filters the list is first read with once it is set (`filtersResetting` holds the list while a cross-reference or permalink resets them, the diary following the address a render later), and any later filter change starts the list over. Reading the list again (a saved change) refetches every batch from its own place: a window opened `around` an entry is read again `from` its first entry's cursor, so the entry it opened at may be gone. `maxPages` keeps 10 batches (200 entries): scrolling on lets go of the batches at the other end, and `useKeepScrollPlace` keeps the first entry on screen where it was while batches come and go (where the browser's own scroll anchoring has not already). The list keeps the previous batches on screen while a new key loads. The entry list renders one flat, keyed list of `article`s and memoizes each card (`EntryViewMode` reads the entries to listen to through a getter), so a batch draws only its own cards: measured in the mock with 3,000 entries, a batch costs the same at 200 entries shown as at 20, which is why the list is windowed by batch rather than virtualized.
- The journal sends its first list request once everything that shapes it is known: the profile config (a failed config request lets it go at once), the default or route diary, and on a permalink the filters it resets, after which it asks `around` the entry with no lookup first. Until then the list query is disabled and the journal shows as loading, so no request is sent with defaults and thrown away.
- Query-string parameters are product behavior: diary scope, import/export presets, entry permalinks, the saved search on screen (`view=<id>`, written beside `diary` when one is applied and dropped as soon as a filter changes), and the journal layout (`layout=calendar` with `month=YYYY-MM`; switching layout adds a history step, changing month replaces it, and a diary change keeps both). The calendar month is a TanStack query under the journal's entry key (`['app', 'entries', 'calendar', …]`), so every change that reloads the list reloads the month too. The life eras are one TanStack query (`['lifeEras']`, `useLifeEraList`) shared by the filter bar, the calendar, the memoir answer form and the profile section; changing or deleting an era also reloads the journal's entry queries and the saved searches, since an era's dates decide what its filter shows. The era filter itself is journal state (`filterEraId`) like the other filters, sent as `eraId` by the list and the calendar and kept in saved searches. The people are one TanStack query (`['app', 'people']`, `usePeopleList`) that every journal entry refresh reloads (it is part of `JOURNAL_ENTRY_QUERY_KEYS` and `fetchEntries` invalidates it), since saving entries changes who is mentioned. The journal hands the people to its composer, editor and entry list through `MentionPeopleContext`, so mentions link and `@` suggests people only there (focus mode, portaled out of the composer or editor, still reads the context and reuses `useMentionAutocomplete` and `MentionSuggestions`, placing the list under the caret line with `belowCaretLine` and moving it from an animation frame callback in each frame the text scrolls, `useScrolledFrames`, so it never trails a smooth scroll); the feed has no provider and shows mentions as text. The composer's and the editor's Markdown editor is loaded on first use (`MarkdownEditor/LazyMarkdownField`, shared by both): the plain textarea standing in for it meanwhile has the same `@` suggestions, whose list sits outside the `Suspense` boundary so it stays open as the editor takes over, and a writer typing in the stand-in goes on in the editor with the same focus and selection (handed over by the stand-in's ref cleanup and the editor wrapper's ref). An entry's Markdown is rendered by `EntryContentRenderer/MarkdownRenderer` (react-markdown and remark-gfm), a chunk of its own that `EntryContentRenderer` starts fetching as soon as it loads itself, alongside the entries, and renders directly once it is there; only an entry shown before it arrives shows its plain text, marked `aria-busy`, and grows when the Markdown replaces it (a task list, a heading). Fetching it on the first Markdown entry instead moved the journal under the writer's pointer a moment after it showed. The people check before sharing (`usePeopleCheck` and `PeopleCheckDialog` in `components/PeopleCheck`, matching in `utils/peopleCheck.ts` with `findMentions` and a whole-word pattern of names and handles) wraps the journal's ways of making an entry public in `useJournalPeopleCheck` (the composer's submit, the editor's save, the card's visibility button and the bulk **Make public**), and the share link (`AuthenticatedShareLinkDialog` with the entry, through `ShareLinkDialog`'s `beforeCreate`) and image card (`ShareImageDialog`'s `checkPeople`) dialogs read the same context; its **Replace** on saved entries goes through `useRewriteEntries`, which saves each with `PUT /api/entries/:id` and reloads `JOURNAL_ENTRY_QUERY_KEYS`. The person filter (`filterPersonId`) follows the journal address (`person=<id>`, kept on a diary change): a link or the back button sets it, opening a person from outside clears the other filters (unless a saved search in the address restores its own), and the filter bar writes it back; the list waits for it like it waits for the route diary. The person view's **Make a book** (`usePersonBook`) finds or saves the saved search of exactly that view (`personViewFilterState`, the same filters `usePersonFilterRoute` sets) and opens the book converter with route state (`buildBookConverterRoute` with a `BookStart` of kind `person`; the journal's picked entries are kind `entries`), which `initialBookOptions` turns into the converter's opening settings; no book endpoint changed, the saved-search source already applying `personId`.
- The writer's font settings follow one path from the API to the screen: `types/config.ts` turns each stored value into CSS (`resolveFontFamily`, `normalizeFontSize`, `resolveFontColor`, and for the spacing steps `resolveLineHeight` and `resolveLetterSpacing`). The font family and size apply to the whole app (`AuthenticatedAppLayout`); the color and spacing apply to entry text only, through `entryTextStyle` (color, line height and letter spacing as an inline style; `{ title: true }` leaves out the line height), which the composer, the entry editor, the journal's entry body, focus mode and the reader use, and `entrySpacingStyle` for the print view. `normal` spacing returns no value, so each view keeps its own stylesheet's spacing. The Markdown editor fixes its own line height with `!important`, so `MarkdownEditor` passes the spacing as custom properties (`entrySpacingVariables`) that `MarkdownEditor.css` applies to the editor's text. The easy-to-read font is the `@fontsource/atkinson-hyperlegible` package, whose regular and bold `@font-face` rules `main.tsx` imports; its license (SIL OFL 1.1) is served beside the app at `/licenses/atkinson-hyperlegible-OFL.txt` (`thoughty-web/public/licenses`).
- Offline, the app runs from a service worker's cache and the device ([ADR 0018](./adr/0018-offline-and-mobile-sync.md)'s conservative first step: private draft capture offline, everything else confirmed by the server). A production build writes `/sw.js` (`src/serviceWorker`, bundled by `scripts/serviceWorkerPlugin.ts`), which keeps the build's own files in a cache per build, loads pages network first and never touches `/api`; it also receives what is shared to the installed app (the manifest's `POST` share target) and hands the shared files to the page over a `MessageChannel` (`shareTargetReceiver.ts`, `sharedFilesClient.ts`), and shows the writing reminder's push messages, opening the app on the page a click names, the app's own paths only (`pushNotifications.ts`). Profile subscribes the browser through it with the Push API (`utils/webPush.ts`, `WritingReminderEmail/usePushDevices.ts`); without a registration (the dev server, a browser without the Push API) the section says the browser cannot show notifications. When the refresh on load reaches no working API, or the API asks it to wait (`429`, kept for every tab in `contexts/refreshThrottle.ts` and tried again on its own once over), `useAuthSession` opens the journal for the writer last confirmed on that browser (`contexts/offlineSession.ts`) with `offline` set in the auth context: `useConfig` then counts as loaded with the remembered look, `OfflineNotice` says so, the composer draft works from `localStorage` as it does on a lost connection, and `authFetch` tries the refresh before each request until it succeeds (then `useSessionQueryClient` reads everything again) or is refused (the session ends). A `GET /api/auth/me` that cannot be answered after a good refresh (`429`, `5xx`, no answer: `contexts/sessionUser.ts`) opens offline the same way, holding the token, and reads `/me` again with backoff; with no writer remembered for that token, `AppShell` shows `SessionUnreachablePage` instead of the sign-in page. Only a `401` or `403` ends the session. See [Security](./security.md#data-protection) for what is remembered.
- Heavy, rarely used libraries load on demand: the book preview imports PDF.js (and its worker, a separate same-origin script) only when it opens ([ADR 0021](./adr/0021-in-app-book-preview-with-pdfjs.md)); speech recognition for the diaries on the writer's own model runs in its own worker (`services/speech`: `deviceTranscriber` decodes the recording with Web Audio and talks to `speechWorker.ts`, which imports transformers.js and the ONNX runtime only when the first recording comes, `recordingTranscriptions` is the background queue the recordings' cards follow, and `MemoirAnswerForm` calls the transcriber directly), so neither library is in the app's bundle and the runtime's WebAssembly is a separate `/assets/` file; and the build puts every translation file in its own `translations` chunk. TypeScript reads a small declaration of the transformers.js API the worker uses (`src/types/vendor/huggingface-transformers.d.ts`, mapped in `tsconfig.json`) instead of the package's typings, which load Node's global types into the app.
- API types are generated from the server's OpenAPI document ([ADR 0004](./adr/0004-openapi-as-contract-source.md)). A test fails if the frontend stops calling a documented product endpoint.
- Everything held for a writer lives under the session: `App.tsx` reads `sessionKey` from the auth context, takes its query client from `useSessionQueryClient(sessionKey)` and keys the tree under the router on it, so a session that ends (sign-out, a failed refresh, account deletion, another tab) starts the app again from an empty cache and fresh state ([Security](./security.md#authentication-and-sessions)).
- Every API call goes through `authFetch` (`contexts/useAuthSession.ts`), which adds the access token, refreshes it once on a 401 (for a request sent with a token, in a session still on) and retries. Its headers come from `buildAuthHeaders` (`services/api/base.ts`): the caller's own, then `Content-Type: application/json` only when the caller set none and the body is JSON text or absent. A `FormData`, `Blob`, `ArrayBuffer`, `URLSearchParams` or stream body keeps the type the browser gives it, so uploads (attachments, memoir recordings, app-import files, book cover images) go out as `multipart/form-data` with their boundary; a JSON type on them makes the API's JSON parser refuse the request before the upload is read.

## API Error Codes

Every error the API raises has Nest's usual body plus a stable, machine-readable `code`: `{ "statusCode": 401, "message": "Invalid or expired verification code.", "error": "Unauthorized", "code": "AUTH_INVALID_2FA_CODE" }`. The `message` stays English for logs and API users; clients translate by `code`. The OpenAPI document describes the body as `ApiErrorResponse`, with the codes as the `ApiErrorCode` enum.

- **Server.** Services throw `apiError(NotFoundException, 'ENTRY_NOT_FOUND')` from `src/common/errors`, which keeps Nest's exception class (and its status) and fills in the code's default message from `API_ERROR_MESSAGES`; a call site may pass a more specific message (a limit, a provider name) under the same code. `ApiErrorCodeFilter` gives every other HTTP error a generic code from its status: class-validator errors (`message` is then a list), guards, the rate limiter and Multer's size limit. Only an unexpected server failure (500) may come without a code.
- **Web.** `readApiErrorMessage` (`services/api/base.ts`) turns a known code into the translation key `apiError_<CODE>` (`utils/translations.apiErrors.ts`, English and French), which screens pass through `t` as before; an unknown code falls back to the server's message, then to the caller's fallback key. Services built on `requestJson` (`services/api/base.ts`) resolve to `{ data, error }`, with `error` already read this way; `cloudSyncService` is one. The key type comes from the generated `ApiErrorCode`, so a code added on the server fails the web type check until it is translated.
- **Changing codes.** A code never changes meaning once released. Add a new one to `API_ERROR_MESSAGES`, run `npm run api:sync`, translate it, and list it here.

| Area | Code | Default message |
|---|---|---|
| Generic, by status | `VALIDATION_FAILED` | The request is invalid |
|  | `UNAUTHORIZED` | Unauthorized |
|  | `FORBIDDEN` | Forbidden |
|  | `NOT_FOUND` | Not found |
|  | `CONFLICT` | Conflict |
|  | `PAYLOAD_TOO_LARGE` | Payload too large |
|  | `RATE_LIMITED` | Too many requests |
|  | `SERVICE_UNAVAILABLE` | Service unavailable |
|  | `BAD_GATEWAY` | Bad gateway |
|  | `INTERNAL_ERROR` | Internal server error |
| Feature flags | `FEATURE_DISABLED` | This feature is turned off for now (`503`, while its [flag](#feature-flags) is off) |
| Sign-in, registration and sessions | `AUTH_INVALID_CREDENTIALS` | Invalid email or password |
|  | `AUTH_ACCOUNT_DELETED` | This account has been deleted. Please contact support if you believe this is a mistake. |
|  | `AUTH_EMAIL_TAKEN` | Email already registered |
|  | `AUTH_USERNAME_TAKEN` | Username already taken |
|  | `AUTH_INVALID_REQUEST` | Invalid auth request |
|  | `AUTH_INVALID_TOKEN` | Invalid token payload |
|  | `AUTH_GOOGLE_NOT_CONFIGURED` | Google sign-in is not configured on this server |
|  | `AUTH_GOOGLE_INVALID_CREDENTIAL` | Invalid Google credential |
|  | `AUTH_GOOGLE_EMAIL_UNVERIFIED` | Google account email is missing or unverified |
|  | `AUTH_KEYCLOAK_TOKEN_MISSING` | Keycloak access token is missing |
|  | `AUTH_KEYCLOAK_TOKEN_INVALID` | Invalid Keycloak access token |
|  | `AUTH_KEYCLOAK_IDENTITY_INCOMPLETE` | Keycloak identity is incomplete or unverified |
|  | `AUTH_REFRESH_TOKEN_MISSING` | Refresh token is missing |
|  | `AUTH_REFRESH_TOKEN_INVALID` | Invalid refresh token |
|  | `AUTH_REFRESH_TOKEN_EXPIRED` | Refresh token expired or revoked |
|  | `AUTH_SESSION_NOT_FOUND` | Session not found |
|  | `AUTH_SESSION_IS_CURRENT` | Use logout to end the current session |
|  | `AUTH_CURRENT_REFRESH_TOKEN_REQUIRED` | Current refresh token is required |
|  | `USER_NOT_FOUND` | User not found |
| Password, account deletion and email verification | `AUTH_INVALID_PASSWORD` | Invalid password |
|  | `AUTH_PASSWORD_REQUIRED` | Password is required to delete account |
|  | `AUTH_PASSWORD_NOT_SET` | Cannot change password for OAuth accounts without existing password |
|  | `AUTH_CURRENT_PASSWORD_INCORRECT` | Current password is incorrect |
|  | `AUTH_WEAK_PASSWORD` | Password must be at least 8 characters, with an uppercase and a lowercase letter, a number and one of !@#$%^&*(),.?":{}\|<> |
|  | `AUTH_INVALID_RESET_TOKEN` | Invalid or expired reset token |
|  | `AUTH_INVALID_VERIFICATION_TOKEN` | Invalid or expired verification token |
|  | `AUTH_INVALID_SIGN_UP_TOKEN` | Invalid, expired, or already used sign-up link |
|  | `AUTH_EMAIL_UNDELIVERABLE` | No email can reach this address. Enter an address you can read. |
|  | `AUTH_EMAIL_ALREADY_SET` | This account already has an email address. |
|  | `AUTH_EMAIL_MISSING` | Add an email address to your account first. |
|  | `EMAIL_DELIVERY_NOT_CONFIGURED` | Email delivery is not configured. |
| Two-factor authentication | `AUTH_2FA_PASSWORD_ACCOUNTS_ONLY` | Email two-factor authentication is available for password accounts only. |
|  | `AUTH_2FA_EMAIL_NOT_VERIFIED` | Verify your email before enabling two-factor authentication. |
|  | `AUTH_2FA_ALREADY_ENABLED` | Two-factor authentication is already enabled. |
|  | `AUTH_2FA_NOT_ENABLED` | Two-factor authentication is not enabled. |
|  | `AUTH_2FA_CODE_NOT_SENT` | Unable to send the verification code. |
|  | `AUTH_2FA_INVALID_CHALLENGE` | Invalid or expired two-factor challenge. |
|  | `AUTH_INVALID_2FA_CODE` | Invalid or expired verification code. |
|  | `AUTH_2FA_CHALLENGE_USED` | Two-factor challenge has already been used. |
|  | `AUTH_2FA_UNAVAILABLE` | Two-factor authentication is unavailable. |
| Entries, tags, revisions and task lists | `ENTRY_NOT_FOUND` | Entry not found |
|  | `ENTRIES_NOT_FOUND` | No matching entries found |
|  | `ENTRY_PIN_LIMIT_REACHED` | Pinned entry limit reached |
|  | `ENTRY_REVISION_NOT_FOUND` | Revision not found |
|  | `ENTRY_TASKS_MARKDOWN_ONLY` | Only Markdown entries have task lists |
|  | `ENTRY_TASK_CHANGED` | That line is no longer a task. Reload the entry and try again. |
|  | `ENTRY_TASK_STALE` | That task changed in its entry since the list was loaded. Check the list and try again. |
|  | `ENTRY_SEALED` | This entry is sealed as a time capsule until it opens |
|  | `ENTRY_NOT_SEALED` | This entry is not sealed |
|  | `ENTRY_RANDOM_NO_MATCH` | No entry matches these filters |
|  | `ENTRY_READER_NO_MATCH` | No entry to read with these filters |
|  | `ENTRY_READER_NOT_FOUND` | This entry is not among the entries being read |
|  | `ENTRY_CHAT_NO_MATCH` | No entry to discuss with these filters |
|  | `TIME_CAPSULE_DATE_INVALID` | Choose an opening date from tomorrow up to 50 years ahead |
|  | `TAG_RENAME_SAME_NAME` | New tag name must be different |
|  | `TAG_NOT_FOUND` | No entries found with that tag |
|  | `RECYCLE_BIN_ENTRIES_NOT_FOUND` | No matching entries in the recycle bin |
| PIN lock | `CONTENT_LOCKED` | This is locked. Unlock it with your PIN. (423) |
|  | `CONTENT_LOCKED_PRIVATE` | Locked diaries and entries stay private |
|  | `CONTENT_PIN_NOT_SET` | Set a PIN in your profile first |
|  | `CONTENT_PIN_INCORRECT` | Wrong PIN |
|  | `CONTENT_PIN_BLOCKED` | Too many wrong PINs. Try again later. |
|  | `CONTENT_PIN_PROOF_REQUIRED` | Enter your current PIN or your account password |
| Diaries and settings | `DIARY_NOT_FOUND` | Diary not found |
|  | `DIARY_NAME_TAKEN` | A diary with this name already exists |
|  | `DIARY_DEFAULT_NOT_DELETABLE` | Cannot delete the default diary |
|  | `DIARY_AI_OFF` | AI is off in this diary (403) |
|  | `DIARY_AI_CONSENT_REQUIRED` | This diary asks before each AI request: confirm what is sent first (403) |
|  | `DIARY_AI_LOCAL` | This diary uses only the writer's own AI model: Thoughty does not send its text to its AI provider (403) |
|  | `SETTINGS_RESERVED` | Settings cannot be changed here |
| Saved searches | `SAVED_SEARCH_NOT_FOUND` | Saved search not found |
|  | `SAVED_SEARCH_NAME_TAKEN` | A saved search with this name already exists |
|  | `SAVED_SEARCH_LIMIT_REACHED` | Saved search limit reached |
| Composer drafts | `COMPOSER_DRAFT_CONFLICT` | The draft was changed on another device |
| Private share links | `SHARE_LINK_NOT_FOUND` | This link is not available |
|  | `SHARE_LINK_LIMIT_REACHED` | Share link limit reached |
|  | `SHARE_LINK_EXPIRY_INVALID` | Choose an expiry from one hour up to a year ahead |
| Personal access tokens and the public API (`/api/v1`) | `ACCESS_TOKEN_NOT_FOUND` | Access token not found |
|  | `ACCESS_TOKEN_LIMIT_REACHED` | Access token limit reached |
|  | `ACCESS_TOKEN_INVALID` | The access token is missing, unknown, revoked or expired |
|  | `ACCESS_TOKEN_SCOPE_MISSING` | The access token does not allow this |
| Life eras | `LIFE_ERA_NOT_FOUND` | Life era not found |
|  | `LIFE_ERA_NAME_TAKEN` | A life era with this name already exists |
|  | `LIFE_ERA_LIMIT_REACHED` | Life era limit reached |
|  | `LIFE_ERA_DATES_INVALID` | A life era cannot end before it starts |
| People | `PERSON_NOT_FOUND` | Person not found |
|  | `PERSON_MERGE_SAME` | A person cannot be merged into themselves |
|  | `PERSON_DATE_INVALID` | This day does not exist in that month |
|  | `PERSON_DATE_YEAR_INVALID` | Write the year with four digits, from 1000 |
|  | `PERSON_DATE_IN_FUTURE` | A date with its year cannot be in the future |
|  | `PERSON_DATE_BIRTHDAY_TWICE` | A person has one birthday |
|  | `PERSON_CONTACT_IN_FUTURE` | The last contact cannot be after today |
| Attachments and audio transcription | `ATTACHMENT_NOT_FOUND` | Attachment not found |
|  | `ATTACHMENT_FILE_NOT_FOUND` | File not found |
|  | `ATTACHMENT_FILE_MISSING` | No file provided |
|  | `ATTACHMENT_TYPE_NOT_ALLOWED` | File type is not allowed |
|  | `ATTACHMENT_TOO_LARGE` | File size exceeds the maximum |
|  | `ATTACHMENT_EXPORT_TOO_LARGE` | Attachment exceeds the export size limit |
|  | `ATTACHMENT_NOT_AUDIO` | Only audio attachments can be transcribed |
|  | `ATTACHMENT_CONTENT_MISMATCH` | The file content does not match its type |
|  | `ATTACHMENT_NOT_VIDEO` | Only video attachments have a poster frame |
|  | `ATTACHMENT_RANGE_NOT_SATISFIABLE` | The requested range is outside the file |
|  | `TRANSCRIPTION_FAILED` | Audio transcription request failed |
|  | `TRANSCRIPT_LOCAL_DIARY_ONLY` | Only a recording in a diary on the writer's own model takes a transcript made in the browser (403) |
|  | `TRANSCRIPT_TOO_LONG` | The transcript is too long to keep (400, over 50,000 characters) |
| Import, export and books | `IMPORT_CONTENT_REQUIRED` | File content is required |
|  | `IMPORT_FILE_TOO_LARGE` | File too large |
|  | `IMPORT_TOO_MANY_ENTRIES` | Too many entries |
|  | `APP_IMPORT_IN_PROGRESS` | These entries are already being imported |
|  | `BOOK_COVER_INVALID` | Cover image must be a PNG or JPEG file no larger than 2 MB. |
|  | `BOOK_TOO_LARGE_FOR_VERSION` | Generated book is too large to save as a version. |
|  | `BOOK_VERSION_NOT_FOUND` | Book version not found |
|  | `BOOK_SAVED_SEARCH_REQUIRED` | Choose a saved search to build the book from |
|  | `BOOK_SAVED_SEARCH_SEMANTIC` | A book cannot be built from a meaning search. Choose a saved search that matches words instead. |
|  | `BOOK_PICKED_ENTRIES_REQUIRED` | Pick at least one entry for the book |
|  | `BOOK_PICKED_ENTRIES_LIMIT` | Too many picked entries for one book |
|  | `BOOK_PICKED_ENTRIES_UNAVAILABLE` | Some picked entries no longer exist or are in the recycle bin. Remove them and try again. |
|  | `BOOK_DEDICATION_TOO_LONG` | The dedication is too long |
|  | `BOOK_EPIGRAPH_TOO_LONG` | The epigraph is too long |
|  | `BOOK_AI_NARRATIVE_KEY_REQUIRED` | AI narrative requires an OpenRouter API key on the server. Disable the AI narrative option to download a plain book. |
|  | `BOOK_AI_DIARY_OFF` | This book holds entries from a diary with AI off or set to ask each time. Turn off the AI narrative and chapter framing, or leave that diary out. |
|  | `BOOK_AI_FRAMING_KEY_REQUIRED` | AI chapter framing requires an OpenRouter API key on the server. Disable chapter introductions and summaries to generate the book without them. |
| AI features and the OpenRouter key | `AI_KEY_NOT_CONFIGURED` | OpenRouter API key is not configured |
|  | `AI_KEY_REJECTED` | OpenRouter rejected this API key |
|  | `AI_PERSONAL_KEY_REQUIRED` | Add a personal OpenRouter API key to view usage |
|  | `AI_CONTENT_REQUIRED` | Entry content is required |
|  | `AI_TAGGED_ENTRIES_REQUIRED` | Tagged entries are required for inspiration |
|  | `AI_PROVIDER_FAILED` | OpenRouter request failed |
|  | `AI_ACCESS_DISABLED` | An admin turned AI features off for your account |
| Cloud sync | `CLOUD_NOT_CONNECTED` | Not connected to this cloud provider |
|  | `CLOUD_CONNECTION_EXPIRED` | Cloud connection expired. Please reconnect. |
|  | `CLOUD_UNKNOWN_PROVIDER` | Unknown provider |
|  | `CLOUD_PROVIDER_NOT_CONFIGURED` | This cloud provider is not set up on this server |
|  | `CLOUD_AUTHORIZATION_REJECTED` | The cloud provider did not accept this sign-in. Please connect again. |
|  | `CLOUD_PROVIDER_FAILED` | The cloud provider could not complete the request |
| Guided memoir | `MEMOIR_UNKNOWN_QUESTION` | Unknown memoir question |
|  | `MEMOIR_NOT_STARTED` | The guided memoir has not been started |
|  | `MEMOIR_ALREADY_STARTED` | The guided memoir is already started |
|  | `MEMOIR_DIARY_REQUIRED` | Choose a diary for your memoir first |
|  | `MEMOIR_ANSWER_EMPTY` | Write an answer or attach a recording |
|  | `MEMOIR_ALREADY_ANSWERED` | This question already has an answer |
|  | `MEMOIR_NO_OPEN_QUESTION` | This week has no unanswered question to set aside |
|  | `MEMOIR_PHOTO_EMPTY` | Tell what is happening in the photo |
|  | `MEMOIR_PHOTO_NOT_IMAGE` | A photo story starts from a JPEG, PNG, GIF or WebP picture |
|  | `MEMOIR_PHOTO_IN_USE` | This picture is already on an entry |
| Opt-in emails | `ON_THIS_DAY_UNSUBSCRIBE_INVALID` | This unsubscribe link is not valid |
|  | `EMAIL_UNSUBSCRIBE_INVALID` | This unsubscribe link is not valid |
| Stats and the year in review | `STATS_INVALID_DATE_RANGE` | The start date must be before or equal to the end date |
|  | `REVIEW_YEAR_EMPTY` | There are no entries to read in this year |
|  | `REVIEW_MOOD_UNAVAILABLE` | The mood of the year could not be read right now |
|  | `REVIEW_WEEK_EMPTY` | There are no entries to read in the past seven days |
|  | `REVIEW_REFLECTION_UNAVAILABLE` | The week could not be reflected on right now |
| Social features and feature requests | `SOCIAL_CANNOT_FOLLOW_SELF` | You cannot follow yourself |
|  | `SOCIAL_CANNOT_LIKE_OWN_ENTRY` | You cannot like your own entry |
|  | `SOCIAL_CANNOT_LIKE_OWN_COMMENT` | You cannot like your own comment |
|  | `SOCIAL_CANNOT_SAVE_OWN_ENTRY` | You cannot save your own entry |
|  | `SOCIAL_CANNOT_MUTE_SELF` | You cannot mute yourself |
|  | `SOCIAL_CANNOT_BLOCK_SELF` | You cannot block yourself |
|  | `COMMENT_NOT_FOUND` | Comment not found |
|  | `COMMENTS_CLOSED` | Comments are closed on this entry |
|  | `COMMENTS_FOLLOWERS_ONLY` | Only followers of its writer can comment on this entry |
|  | `COMMENT_PIN_HIDDEN` | Show this comment again before pinning it |
|  | `FEATURE_REQUEST_NOT_FOUND` | Feature request not found |
|  | `AUDIENCE_REQUIRED` | Choose at least one person or list to share this entry with |
|  | `AUDIENCE_NOT_FOLLOWER` | Only your approved followers can be chosen |
|  | `READER_LIST_NOT_FOUND` | List not found |
|  | `READER_LIST_NAME_TAKEN` | You already have a list with this name |
|  | `READER_LIST_LIMIT_REACHED` | You have reached the limit of 50 lists |
|  | `SOCIAL_CANNOT_MESSAGE_SELF` | You cannot write to yourself |
|  | `CONVERSATION_NOT_FOUND` | Conversation not found |
|  | `CONVERSATION_READ_ONLY` | You can write only to a writer who follows you and whom you follow |
|  | `MESSAGE_ENTRY_NOT_PUBLIC` | Only a public entry, or one shared with selected people, can be shared in a message |
|  | `MESSAGE_ENTRY_NOT_SHARED` | This entry is not shared with everyone this message would reach |
|  | `MESSAGE_NOT_FOUND` | Message not found |
|  | `MESSAGE_REQUEST_PENDING` | Your message request is waiting for this writer to accept it |
|  | `MESSAGE_REQUEST_NOT_FOUND` | Message request not found |
|  | `CONVERSATION_NOT_GROUP` | This conversation is not a group |
|  | `GROUP_CREATOR_ONLY` | Only the writer who made this group can do this |
|  | `GROUP_FULL` | This group already has 20 writers |
| Shared diaries | `SHARED_DIARY_FULL` | This diary already has 20 writers, invites included |
|  | `SHARED_DIARY_OWNER_ONLY` | Only the owner of this diary can do this |
|  | `SHARED_DIARY_NOT_SHAREABLE` | Your default diary, a locked diary and your memoir diary cannot be shared |
|  | `SHARED_DIARY_ALREADY_MEMBER` | This writer is already in this diary or invited to it |
|  | `SHARED_DIARY_LOCKED_OUT` | A shared diary cannot be locked or made your default diary |
|  | `SHARED_DIARY_INVITE_NOT_FOUND` | Invite not found |
|  | `SHARED_DIARY_AUTHOR_ONLY` | Only the writer of this entry can do this |
| AI chats shared under an entry | `AI_CHAT_NOT_FOUND` | This entry has no AI chat to share |
|  | `AI_CHAT_ENTRY_PRIVATE` | Only the AI chat of a public entry, or of one shared with selected people, can be shared |
|  | `AI_CHAT_NOT_SHARED` | This AI chat is not shared |
|  | `SOCIAL_CANNOT_LIKE_OWN_AI_CHAT` | You cannot like your own AI chat |
| Reporting and moderation | `SHARING_RESTRICTED` | Moderation has paused sharing on your account for now; you can still write privately |
|  | `REPORT_OWN_ENTRY` | You cannot report your own entry |
|  | `REPORT_ALREADY_SENT` | You already reported this entry |
|  | `ADMIN_ONLY` | Only an admin can do this |
|  | `MODERATION_CASE_NOT_FOUND` | This entry has no open report |
|  | `MODERATION_ACTION_REQUIRED` | Choose at least one action to uphold the reports, and none to dismiss them |
|  | `MODERATION_DATE_IN_PAST` | Choose a date in the future |
|  | `MODERATION_WRITER_NOT_FOUND` | No such writer |
|  | `MODERATION_NOTHING_TO_LIFT` | This writer is neither suspended nor banned from sharing |
| The Admin area's AI pages | `ADMIN_WRITER_NOT_FOUND` | No such writer |
|  | `ADMIN_AI_ACCESS_UNCHANGED` | AI is already in that state for this writer |
|  | `ADMIN_AI_MODEL_NOT_OVERRIDDEN` | This task has no admin override to clear |
| The Contact page form | `CONTACT_INVALID_REQUEST` | This message could not be accepted |
|  | `CONTACT_NOT_CONFIGURED` | Messages cannot be sent from the Contact page on this server |
|  | `CONTACT_NOT_SENT` | The message could not be sent. Try again later |
| Reminders on devices (`/api/push-subscriptions`) | `PUSH_NOT_CONFIGURED` | Reminders on devices are not available on this server (503) |
|  | `PUSH_SERVICE_UNSUPPORTED` | This browser’s push service is not supported |
|  | `PUSH_DEVICE_LIMIT_REACHED` | Too many devices have reminders on; remove one first |
|  | `PUSH_DEVICE_NOT_FOUND` | Device not found |

## Data Ownership Rules

- `entries` owns entry lifecycle rules; other modules call its services. `diaries` owns the default diary and moving entries off a deleted diary.
- Deleting an entry only sets `deleted_at`; `recycle-bin` owns restoring and purging. Queries that bypass TypeORM's entity filtering (raw SQL, `update`, `delete`) must add `deleted_at IS NULL` themselves.
- A query that reads entry text, tags, mood, mentions or files for a writer leaves their locked entries out unless the request is unlocked (`readableEntrySql(userId)` and its siblings in `src/common/content-lock`), or refuses a locked entry with `assertEntryUnlocked`; a new read path adds one, and its route joins the gated routes of the `content-lock` contract suite.
- `attachments` owns object-storage keys and file validation. Original filenames are never storage keys.
- `config` owns preferences and encrypted integration settings. `cloud-sync` owns job status, locking, retries, and provider sync state.
- `memoir` owns the question catalogue, which entry answers which question, and which entries tell a photo's story. Answers and photo stories are created through the `entries` service, so entry rules still apply.
- `share-links` owns the reader's access to shared content. It reads entries, attachments and book versions itself with the share link's checks (live account, entry outside the recycle bin and not sealed), and an `entries` trigger deletes an entry's links when it is binned or sealed, so no `entries` code needs to know about links.
- The public feed reads only entries that are both public and moderation-visible ([ADR 0013](./adr/0013-public-social-content-and-moderation.md)), and, for their writer and the readers they chose, entries shared with selected people. Every social read of an entry goes through the one rule in `src/common/entry-audience` (`inFeedFor(alias, reader)`; `null` for public entries alone), never its own `visibility = 'public'` test; that rule also leaves out every entry of a writer moderation suspended or banned from sharing (`sharingRestricted`), and only `moderation` changes `moderation_status` or the restriction. New social features must not reuse private-entry assumptions without extending that ADR.
- Repeated entry-list reads are served from a short-lived per-pod cache (30 s by default, `ENTRIES_CACHE_TTL_SECONDS`), checked on every read against the writer's version in `entry_list_versions`, which database triggers on every table the list reads move on in the commit that changes it ([ADR 0022](./adr/0022-versioned-entry-list-cache.md)). Writers never invalidate the cache themselves: a write from any service, replica, the worker or raw SQL shows in the next read. A table the list starts to read needs the trigger in the migration that adds it (`entry-list-cache.integration.spec.ts` fails otherwise).

## ADR Process

Write or update an ADR when a change affects:

- runtime topology or deployment ordering
- the persistence model, ownership boundaries, or deletion behavior
- security, privacy, authentication, authorization, or abuse controls
- the API contract or the frontend/backend boundary
- background processing, queues, or sync
- observability, backup, recovery, or production operations
- the product's shape, such as social feeds, real-time messaging, paywalls, or offline sync

Status is `Proposed` for a decision that guides upcoming work, `Accepted` for implemented or committed architecture, and `Superseded` when a newer ADR replaces it.

## Decision Records

| ADR | Status | Decision |
|---|---|---|
| [0001](./adr/0001-documentation-structure.md) | Accepted | Split Documentation Out of Root README |
| [0002](./adr/0002-modular-monolith-and-route-driven-ui.md) | Accepted | Adopt a Modular Monolith with a Route-Driven UI Shell and Feature-Oriented Code Structure |
| [0003](./adr/0003-typescript-first-technology-stack.md) | Accepted | Standardize on a TypeScript-First Full-Stack Platform |
| [0004](./adr/0004-openapi-as-contract-source.md) | Accepted | Use Backend OpenAPI as the Source of Truth for API Contracts |
| [0005](./adr/0005-selective-cqrs-in-entry-domain.md) | Accepted | Apply Selective CQRS in the Entry Domain |
| [0006](./adr/0006-database-backed-cloud-sync-worker.md) | Accepted | Run Scheduled Cloud Sync Through a Separate Worker and Database-Backed Queue |
| [0007](./adr/0007-code-quality-and-verification-gates.md) | Accepted | Keep Code Quality Enforcement Lightweight but Continuous |
| [0008](./adr/0008-security-authentication-and-owasp-baseline.md) | Accepted | Establish a Secure-by-Default Authentication and OWASP Baseline |
| [0009](./adr/0009-rate-limiting-and-abuse-controls.md) | Accepted | Apply Layered Rate Limiting for Baseline Abuse Resistance |
| [0010](./adr/0010-journal-data-model.md) | Accepted | Model the Journal Around Diaries, Dated Entries, Revisions, and Attachments |
| [0011](./adr/0011-attachments-and-object-storage.md) | Accepted | Store Attachments as Metadata in PostgreSQL and Blobs in S3-Compatible Object Storage |
| [0012](./adr/0012-delivery-health-and-operational-model.md) | Accepted | Keep Delivery and Operational Verification Simple, Explicit, and Repository-Owned |
| [0013](./adr/0013-public-social-content-and-moderation.md) | Accepted | Define Public Social Content and Moderation Before Building Feed Features |
| [0014](./adr/0014-real-time-notifications-and-messaging.md) | Proposed | Choose a Real-Time Notifications and Messaging Model Deliberately |
| [0015](./adr/0015-observability-baseline.md) | Accepted | Establish a Privacy-Aware Observability Baseline |
| [0016](./adr/0016-backup-and-disaster-recovery.md) | Accepted | Define Backup and Disaster Recovery for Journal Data |
| [0017](./adr/0017-feature-flags-and-entitlements.md) | Accepted | Separate Feature Flags from User Entitlements |
| [0018](./adr/0018-offline-and-mobile-sync.md) | Proposed | Decide Offline and Mobile Sync Before Building Mobile Apps |
| [0019](./adr/0019-explicit-delivery-jobs.md) | Accepted | Use Explicit Delivery Jobs and Non-Blocking Verification |
| [0020](./adr/0020-browser-side-app-imports-and-streamed-archives.md) | Accepted | Read Other Apps' Exports in the Browser and Stream the Full Export |
| [0021](./adr/0021-in-app-book-preview-with-pdfjs.md) | Accepted | Preview Books Page by Page with a Pinned, Self-Hosted PDF.js |
| [0022](./adr/0022-versioned-entry-list-cache.md) | Accepted | Check the Journal List Cache Against a Version the Database Keeps |
| [0023](./adr/0023-video-attachments.md) | Accepted | Take Videos Through a Disk-Buffered Upload, With Poster Frames Drawn in the Browser |
| [0024](./adr/0024-private-share-links.md) | Accepted | Private Share Links Read Without an Account |
| [0025](./adr/0025-realtime-socket-with-postgres-notify.md) | Accepted | Push Message and Public Entry Changes Over a WebSocket, Fanned Out with PostgreSQL NOTIFY |

## ADR Template

```markdown
# ADR NNNN: Title

- Status: Proposed | Accepted | Superseded
- Date: YYYY-MM-DD

## Context

What problem, constraint, or opportunity requires a decision?

## Decision

What are we choosing?

## Rationale

Why is this choice better than the alternatives for Thoughty right now?

## Consequences

What does this make easier, harder, required, or explicitly deferred?
```

# Operations Runbook

How to check and troubleshoot a deployed Thoughty. Deployment itself is in the [Deployment Guide](./deployment.md). Commands target production (`apps`). For standalone, use namespace `thoughty` and the Vault Agent files in `/vault/secrets`.

| Surface | Location |
|---|---|
| Application | `https://thoughty.swirlit.dev` |
| GitLab | `https://gitlab.swirlit.dev/swirl/thoughty` |
| Argo CD | `https://argocd.swirlit.dev/applications/thoughty` |
| SonarQube | `https://sonarqube.swirlit.dev/dashboard?id=swirl%3Athoughty` |
| Grafana / Kibana | **Thoughty Overview** / **Thoughty — Application Logs** |

## Health Checks

```bash
kubectl get application thoughty -n infra
kubectl get deployment,pod,cronjob,externalsecret -n apps | grep thoughty
kubectl exec deployment/thoughty-server -n apps -- wget -qO- http://localhost:3001/api/health
```

Healthy means: Argo CD `Synced` and `Healthy` at the expected revision, all four Deployments available (`thoughty-server`, `thoughty-web`, `thoughty-cloud-sync-worker`, and `thoughty-unleash`), every External Secret `Ready=True`, and `/api/health` returning `"status":"ok"`. `/api/health` is public (only `/api/auth/sso` sits behind the OAuth2 Proxy middleware; other protected `/api` routes answer `401` JSON without a token) and does not check the database; use `thoughty_database_up`.

Probes on API (`/api/health`) and web (`/`): liveness every 10s with a 5s timeout restarts a pod after 6 failures (about a minute); readiness every 5s with a 3s timeout. The worker has no probes.

## Logs and Metrics

```bash
kubectl logs deployment/<thoughty-server|thoughty-web|thoughty-cloud-sync-worker> -n apps --tail=200
```

API and worker logs are JSON lines. Request logs carry `requestId` (also the `x-request-id` response header), `method`, `path`, `statusCode`, `latencyMs`, and `userId`, for every request under `/api`, unknown routes included (`applyRequestLogging` registers the middleware with Nest 11's named wildcard `{*splat}`, so the API starts without an `Unsupported route path` warning). They never contain bodies, auth headers, journal content, AI text, or tokens: a private share link's path is logged (and counted in the metrics) as `/api/shared/:token…`, and the web NGINX leaves `/s/…` and `/api/shared/…` out of its access log. A proxy in front of the app that logs paths (Traefik access logs, Cloudflare) would record share link tokens, which are secrets: keep such logs off or redact those paths. The Kibana dashboard is shipped as a ConfigMap labeled `swirl-cloud.io/kibana-saved-objects: "true"` (`infra/k8s/overlays/swirl-cloud/observability.yaml`) and imported automatically by platform discovery.

`/api/metrics` exports request counts and latency, `thoughty_database_up`, `thoughty_cloud_sync_jobs{status}`, `thoughty_cloud_sync_stuck_jobs` (locked over 15 minutes), `thoughty_feature_usage_total` (no user data), the north-star metric and sign-up funnel (below), and process memory and uptime. Prometheus scrapes the API pods by annotation; the endpoint answers only private-network addresses, so it returns `404` through the public URL. The optional `infra/k8s/components/monitoring` component holds the `thoughty-alerts` PrometheusRule ([ADR 0015](./adr/0015-observability-baseline.md)). Its expressions match the Thoughty pods and Deployments by name, not by namespace, so they work in any namespace. No overlay includes it, because swirl-cloud runs a plain Prometheus without the Prometheus Operator and Argo CD would reject the unknown resource. To alert in production, add the same rules to the platform's Prometheus configuration; on a cluster with the Operator, add the component to the overlay and make sure the API pods are scraped.

### North-star metric and sign-up funnel

The product's north-star metric is **weekly writing days per active writer**: the days on which writers wrote in the last 7 days, divided by the writers who wrote in the last 28 days (0 to 7; it rises when writers come back more often and falls when writers drift away). Both it and the funnel are counts of accounts computed in the database (`WritingEngagementMetricsService`); no entry text, account, date or other per-person value leaves it.

- **A written entry** is one saved on the day it is dated, a day either way allowed for the writer's time zone and late-night writing (`entries.date` within a day of `created_at`). Imports and back-dated entries do not count, entries since moved to the recycle bin do, and accounts being deleted (`users.deleted_at`) are left out everywhere.
- **A writing day** is a date (the writer's day) with a written entry saved in the last 7 days, at most 7 per writer.

| Metric | Meaning |
|---|---|
| `thoughty_weekly_writing_days_per_active_writer` | `thoughty_writing_days_7d` / `thoughty_active_writers{window="28d"}`, 0 when no one wrote |
| `thoughty_writing_days_7d` | writing days in the last 7 days, summed over writers |
| `thoughty_active_writers{window="7d"\|"28d"}` | accounts with a written entry saved in the window |
| `thoughty_sign_up_funnel_accounts{stage}` | accounts created 28 to 56 days ago (each has had its first four weeks): `signed_up` (all of them), `first_entry` and `fifth_entry` (1 and 5 written entries in the first four weeks), `week_four` (a written entry in days 22 to 28 after sign-up); each stage is counted on its own, so `week_four` can include writers below five entries |

Each API pod runs the two queries at most every 15 minutes and serves the cached counts in between (they move over days); while the database cannot answer, the lines are left out instead of reading as zero. Every pod reports the same values, so dashboards take `max`, not `sum`. The **Thoughty Overview** dashboard shows the north-star metric over time and the funnel as shares of `signed_up`.

## Feature Flags

Six flags switch a feature off for everyone without a new image: `ai`, `bookConverter`, `cloudSync`, `lifeErp`, `publicSharing` and `sharedDiaries` ([what each covers](./architecture.md#feature-flags)). While one is off, its routes answer `503 FEATURE_DISABLED` and the web hides it with a short note; nothing stored is changed or deleted, and turning it back on restores the feature as it was (queued cloud syncs run, private links open again, public entries reappear in the feed).

Read the flags the API serves now (`TOKEN` holds a signed-in bearer access token; never commit it):

```bash
curl -H "Authorization: Bearer $TOKEN" https://thoughty.swirlit.dev/api/config/feature-flags
```

Switch one off:

- **In Unleash** (production): turn the toggle off in the `production` environment (below). Each API pod and the worker read it within `FEATURE_FLAG_CACHE_TTL_MS` (60 s by default), and open browsers within a minute more, when their window regains focus (a reload shows it at once). Turning it back on works the same way.
- **With a JSON provider** (`FEATURE_FLAG_PROVIDER=json`, the default when `FEATURE_FLAG_PROVIDER_URL` is set): change the document it serves, e.g. `{"flags": {"ai": false}}`; `FEATURE_FLAG_PROVIDER_TOKEN`, if set, goes as `Authorization: Bearer`.
- **Without a provider**: set `FEATURE_FLAGS: "ai=false"` (comma-separated, `flag=false` or `flag=true`) in `infra/k8s/overlays/swirl-cloud/configmap-patch.yaml`, commit, let Argo CD sync (self-heal reverts a `kubectl edit`), then restart both workloads, since a ConfigMap is read into the environment at start: `kubectl rollout restart deployment/thoughty-server deployment/thoughty-cloud-sync-worker -n apps`. A provider, when set, wins over `FEATURE_FLAGS` for the flags it names, so this is also the value a flag keeps when the provider has no toggle for it.

When the provider cannot be reached, times out (3 s) or answers an error, the API keeps the flags it last read and logs `Feature flag provider unavailable` with the error (never the token); before any answer (after a restart) it uses `FEATURE_FLAGS` and the defaults, every feature on. It tries again once a TTL, not on every request. So an Unleash outage changes nothing for writers until a pod restarts, and then every feature is on, as without a provider.

### Unleash

Production reads its flags from a self-hosted Unleash in `apps` (`infra/k8s/overlays/swirl-cloud/unleash.yaml`): `FEATURE_FLAG_PROVIDER: unleash` and `FEATURE_FLAG_PROVIDER_URL: http://thoughty-unleash:4242/api` in `configmap-patch.yaml`, and a backend token as `FEATURE_FLAG_PROVIDER_TOKEN` in Vault `apps/thoughty/app`. The API asks `GET /api/client/features` with `Authorization: <token>`, `UNLEASH-APPNAME: thoughty-server` and `UNLEASH-INSTANCEID: <pod name>`. Unleash keeps its own data in the `unleash` database on the platform PostgreSQL, created by the `thoughty-unleash-db-setup` hook from Vault `apps/thoughty/unleash` (`DATABASE_USERNAME`, `DATABASE_PASSWORD`, `DATABASE_NAME`, `UNLEASH_DEFAULT_ADMIN_PASSWORD`); it runs its own migrations at start. It has no Ingress, and its NetworkPolicy lets only the API, its canary and the worker reach it.

First setup, on the control-plane host (the commit that adds Unleash fails the deploy's health wait until step 1 is done, so do it first):

1. Create `apps/thoughty/unleash`: re-run `infra/scripts/configure-gitlab.sh` (or onboarding), which generates the passwords when the path is missing and never overwrites it. Then sync; Unleash starts in waves 2 to 4, after the app.
2. Open the UI: `kubectl port-forward -n apps svc/thoughty-unleash 4242:4242`, then `http://localhost:4242`, user `admin`, password `UNLEASH_DEFAULT_ADMIN_PASSWORD` from Vault (used only when Unleash creates its first user; change it in the UI afterwards, the Vault value then no longer applies).
3. Create the toggles in the `default` project, one per flag, named exactly as the app's flags (case counts): `ai`, `bookConverter`, `cloudSync`, `lifeErp`, `publicSharing`, `sharedDiaries` (type *Kill switch* or *Release*). `lifeErp` (Life tracking, [ADR 0029](./adr/0029-life-erp-data-model.md)) is on by default in production (`FEATURE_FLAGS: ""` in the overlay, opt-in per writer in Profile), so enable its toggle or leave it unset to keep it on. In the `production` environment enable each one with the standard strategy, or a gradual rollout at 100% (Unleash's default when you enable it): that is the feature on. Disabling the toggle in `production` is the feature off. A toggle that does not exist leaves its flag to `FEATURE_FLAGS` and the defaults (on), so an unfinished setup switches nothing off.
4. Create a backend token: **Admin settings › API access › New API token**, type *Backend* (shown as *Client* in older versions), project `default`, environment `production`. Put it in Vault with the CLI, signed in as for the other values: `vault kv patch secret/apps/thoughty/app FEATURE_FLAG_PROVIDER_TOKEN=-` reads it from stdin, so it stays out of the shell history (never commit it or paste it in a ticket).
5. Let External Secrets refresh `thoughty-app` (hourly, or at once: `kubectl annotate externalsecret thoughty-app -n apps force-sync="$(date +%s)" --overwrite`), then `kubectl rollout restart deployment/thoughty-server deployment/thoughty-cloud-sync-worker -n apps`, since the token is read at start.
6. Check: `kubectl logs deployment/thoughty-server -n apps | grep 'Feature flag provider unavailable'` shows nothing new after a minute; toggle `ai` off, wait a minute, and `GET /api/config/feature-flags` (above) answers `"ai": false`; turn it back on. In Unleash, the toggle's **Metrics** stay empty (the API sends no usage metrics).

Until step 4 is done, the API logs `Feature flag provider unavailable` (`Unleash returned 401`) once a minute per pod and keeps every feature on.

What the API reads: a toggle is on when it is enabled in the token's environment and has no strategy, or an active strategy that is on for everyone, the standard one or a gradual rollout at 100%, without constraints or segments. The API holds one value per flag for all writers, so it cannot evaluate anything that depends on who asks: a rollout below 100%, user IDs, IP addresses, hostnames, custom strategies, constraints and segments do not turn a toggle on (it reads as off unless another strategy is on for everyone). Variants, dependencies between toggles and impression data are ignored, and toggles with other names (another project's, if the token can see them) are ignored too.

Operations: Unleash's `/health` and `/ready` back its probes. Its state is the `unleash` database, covered by the platform PostgreSQL's backups; losing it loses the toggles and tokens, and the API then runs on the defaults until they are created again. To rotate the token, create a new one, put it in Vault, refresh and restart as in step 5, then delete the old one. To update Unleash, take the new tag's index digest (`Docker-Content-Digest` of its manifest, or `digest` from `https://hub.docker.com/v2/repositories/unleashorg/unleash-server/tags/<tag>`), scan it as in [Security](./security.md#container-images), and change `newTag` and `digest` of `unleashorg/unleash-server` in the overlay's `kustomization.yaml` together; read Unleash's release notes first, since it migrates its database at start and a rollback past a migration needs a database restore. To roll Unleash back entirely, revert the commit: the API goes back to `FEATURE_FLAGS` after its restart.

Each refused request is a `503` in `thoughty_http_requests_total`, so the 5xx alert counts them. The web stops sending them once it has read the flags, so only browsers left open from before the change send a few, for at most a minute or two; a 5xx rate that stays up after a flag change is something else.

## Migrations

Production runs the `thoughty-db-migrate` hook before the rollout. If it fails, save its logs, check that the `thoughty-database` secret is ready and the database reachable, and read the `migrations` table. Do not restart the worker until the schema matches the code.

Run by hand (standalone needs this after every deploy):

```bash
kubectl exec deployment/thoughty-server -n apps -- node dist/scripts/migrate.js
kubectl exec deployment/thoughty-server -n thoughty -- sh -c \
  '. /vault/secrets/database && . /vault/secrets/app && node dist/scripts/migrate.js'
```

### Renamed Usernames

Migration `1788134400000-case-insensitive-usernames` makes usernames unique ignoring case. Accounts whose usernames differed only in case were renamed, all but one per name, to `<username>-<id>` ([Data model](data-model.md#usernames-and-addresses)); they still sign in by email. The app tells them nothing and has no way to change a username (the owner's decision of 2026-11-23): the operator tells each one, by email, from this list of the live renamed accounts with their addresses, after the migration has run in production:

```sql
SELECT r.user_id, r.previous_username, r.username, u.email, r.renamed_at
  FROM username_renames r JOIN users u ON u.id = r.user_id
 WHERE u.deleted_at IS NULL
 ORDER BY r.renamed_at, r.user_id;
```

### Accounts Sharing an Address

The same migration lower-cases every account's email. If two accounts have addresses that differ only in case, it stops with `N e-mail address(es) belong to more than one account when compared ignoring case` and changes nothing (the whole pending batch rolls back). No rule can pick the owner, so decide per address before deploying again: find them with `SELECT lower(email), array_agg(id ORDER BY id) FROM users GROUP BY lower(email) HAVING count(*) > 1`, then keep the address on the account its owner uses (usually the verified one, or the one signed in to last) and give the other an address its owner confirms, or, when it is an abandoned duplicate, soft-delete it and move its address aside so the worker purges it (`UPDATE users SET deleted_at = now(), deletion_reason = 'Duplicate address', email = 'duplicate-' || id || '@invalid' WHERE id = …`, after exporting anything worth keeping). Then run the migration again.

### Accounts Without an Email Address

Migration `1790380800000-required-user-email` makes `users.email` required. An account that had none (NULL or blank) gets the placeholder `user-<id>@invalid`, on the reserved `.invalid` domain no mail reaches, and is marked unverified ([Data model](data-model.md#accounts-without-an-address)); the migration never stops on them. Nothing is ever emailed to a placeholder, and at the next sign-in the writer is asked for a real address, which takes effect once they open the link sent to it (a Google or Keycloak account linked to its provider takes the provider's address on its own). Find the accounts still waiting, and those that gave an address not yet confirmed:

```sql
SELECT id, username, auth_provider, pending_email, two_factor_enabled, created_at, updated_at
  FROM users
 WHERE (email LIKE '%@invalid' OR email LIKE '%.invalid') AND deleted_at IS NULL
 ORDER BY id;
```

An account with email two-factor sign-in on cannot receive its code until it has an address, so it cannot sign in: once its owner has proven who they are another way, turn two-factor off for it (`UPDATE users SET two_factor_enabled = false WHERE id = …`) so they can sign in and add one. Rolling the migration back turns the placeholders into NULL again.

## Admins

Only an admin sees the **Admin** menu (moderation, the AI pages and the app settings: `/admin/moderation`, which the old `/moderation` still opens, `/admin/ai-models`, `/admin/ai-usage`, `/admin/ai-access`, `/admin/settings`) and its API (`/api/admin/moderation/*`, `/api/admin/ai/*` and `/api/admin/settings/*`, every route behind `AdminGuard`: `403 ADMIN_ONLY` for anyone else). The role is the `users.is_admin` flag, which no API route sets: the owner grants it from a shell with database access, by the account's address (any case; the account must not be deleted), and takes it back the same way. It takes effect on the next request, whatever access token is in use; the navigation offers the menu once the web app reads `GET /api/auth/me` again (a reload).

```bash
# Development (thoughty-server, with the database settings of .env)
npm run admin:grant -- owner@example.com
npm run admin:revoke -- owner@example.com

# Production, from the release image
kubectl exec deployment/thoughty-server -n apps -- node dist/scripts/set-admin.js owner@example.com
kubectl exec deployment/thoughty-server -n thoughty -- sh -c \
  '. /vault/secrets/database && . /vault/secrets/app && node dist/scripts/set-admin.js owner@example.com --revoke'
```

List the admins with `SELECT id, username, email FROM users WHERE is_admin AND deleted_at IS NULL;`. Every decision an admin takes is in `moderation_actions` (`admin_id`, `writer_id`, `entry_id`, `action`, `reason`, `deadline`, `until`, `note`, `created_at`); `admin_id` is null for an entry the worker hid when its deadline passed (`auto_hide`), and `note` is set on a `lift` alone.

### Moderation queue

- **AI pre-check.** The worker (`ModerationWorkerService`, every minute) classifies new reports with the shared `OPENROUTER_API_KEY` and the `moderation` task's model: an admin's override (**Admin › AI models**), else `OPENROUTER_MODERATION_MODEL`, else `OPENROUTER_TAG_MODEL`, else `openai/gpt-4o-mini`. With no shared key, or the `ai` flag off, reports queue **Not checked** and nothing is sent; so do the reports of an entry whose diary keeps its entries from AI, and those the provider fails on (logged nowhere with their text). A report stays **Waiting for the AI pre-check** only while the worker is down: `SELECT COUNT(*) FROM entry_reports WHERE ai_status = 'pending';` should stay near zero. The admin can decide either way.
- **Deadlines.** The same loop hides an entry still shared (public or with selected people) once the deadline the admin gave passed, and tells its writer. It checks each request once, at its deadline.
- **Appeals** arrive by email from the Contact page, with the subject **Thoughty appeal: <name>**.
- **Lifting a suspension or a ban**, for example once an appeal is upheld: **Admin › Moderation › Restricted writers** lists the writers suspended or banned from sharing now (who, until when or since when, and the decision behind it: its date, its entry and its reason; at most 100, the most recently restricted first). **Lift restriction** asks for a note saying why (required, up to 500 characters, for admins alone) and then clears both the suspension and the ban (`POST /api/admin/moderation/writers/:writerId/lift`), logging a `lift` row with the admin and the note in the same transaction. The writer may share again at once and is told in the bell (**Your public sharing is restored**), never by whom nor the note. Entries moderation hid or removed stay so: lifting does not unhide them, and no screen does; a pending request to make an entry private keeps its deadline. Do not clear the columns by hand: the log would not record it. To read the lifts: `SELECT created_at, admin_id, writer_id, note FROM moderation_actions WHERE action = 'lift' ORDER BY created_at DESC;`.

### AI models, usage and access

- **AI models.** **Admin › AI models** lists the ten AI tasks (`tag`, `writing`, `chat`, `tone`, `summary`, `prompt`, `book`, `embedding`, `transcription`, `moderation`, defined in `modules/ai/ai-tasks.ts`) with the model each runs with for writers who chose none, and where it comes from: an admin override, else the environment (`OPENROUTER_TAG_MODEL` for the seven text tasks; `OPENROUTER_EMBEDDING_MODEL`, `OPENROUTER_TRANSCRIPTION_MODEL`; `OPENROUTER_MODERATION_MODEL` then `OPENROUTER_TAG_MODEL`), else the built-in model. Setting an override (`PUT /api/admin/ai/models/:task`, an OpenRouter id checked by its form only: OpenRouter is not asked, so check it offers the model) or clearing it (`DELETE`) writes `app_settings` (`ai.model.<task>`) and an `admin_actions` row (`ai_model_set` or `ai_model_clear`, with the models before and after) in one transaction. Each process reads the overrides through a 30-second cache (`AiModelDefaultsService`: a time-to-live rather than the real-time `NOTIFY`, so neither the API nor the worker needs a listening connection for it): the replica that took the change uses it at once, every other replica and the worker within 30 seconds, with no restart. A writer's own model for a text task (Profile › AI Configuration) still comes first. Changing the environment variables still needs a restart, and an override hides them until it is cleared. To read the log: `SELECT created_at, admin_id, task, previous_model, model FROM admin_actions WHERE action LIKE 'ai_model_%' ORDER BY created_at DESC;`. If a model is wrong (the provider refuses it), every request of that task fails with `AI_PROVIDER_FAILED`: clear the override.
- **AI usage.** **Admin › AI usage** (`GET /api/admin/ai/usage?days=7|30|90`) sums `ai_usage_events` over the period (the index `idx_ai_usage_events_created_at` keeps it cheap): AI calls, prompt and answer tokens and the cost the provider reported (0 when it reported none), per model the provider answered with, per AI task (`byTask`; rows from before migration `1791590400000-ai-usage-task` have no task and are listed last as "Not recorded"), per key (the server's or the writers' own), and the 20 writers with the most tokens by username and id (accounts being deleted left out of that list, kept in the totals). The report pre-check's calls are recorded for no writer, on the server's key. The rows record no text.
- **AI access.** **Admin › AI access** finds a writer by username or id and turns AI off for them, or back on (`PUT /api/admin/ai/access/:writerId` with `{ enabled, note }`, the note required, up to 500 characters, for admins alone). Off, every AI request of theirs is refused with `403 AI_ACCESS_DISABLED` on every replica at once (the check reads the writer's `aiAccessDisabledAt` setting on each call, in `resolveOpenRouterCredential`), with their own key too; their entries save without AI tags; the moderation pre-check of entries they wrote is not affected (it is the deployment's, not theirs). The change, its `admin_actions` row (`ai_disable` or `ai_enable`, with the writer and the note) and the writer's bell notice are one transaction; the writer is never told who nor why. Turning AI off does not touch their account, their journal, their sharing or their sessions. Writers with AI off now: `SELECT u.id, u.username, s.value FROM settings s JOIN users u ON u.id = s.user_id WHERE s.key = 'aiAccessDisabledAt';`. Do not insert or delete that setting by hand: the log and the writer's notice would not record it.

### App settings: announcement, read-only maintenance, limits

**Admin › App settings** (`GET /api/admin/settings`) changes three things, each stored in `app_settings` (`announcement` and `maintenance` as JSON, `limit.<key>` as a number) with an `admin_actions` row in the same transaction: the action (`banner_publish`, `banner_unpublish`, `maintenance_on`, `maintenance_off`, `limit_set`, `limit_reset`), the `setting` key, its `previous_value` and `value`, and the admin's optional `note`. Every API replica and the worker read them through one 30-second cache (`AppSettingsCacheService`, the one the AI models use): the replica the admin used applies a change at once, every other replica and the worker within 30 seconds, with no restart and no message between them. Writers' apps ask again within five minutes, when their tab comes back, and at once when a request answers `503`. To read the log: `SELECT created_at, admin_id, action, setting, previous_value, value, note FROM admin_actions WHERE setting IS NOT NULL ORDER BY created_at DESC;`. Do not write these rows by hand: the log would not record it (and a hand-written limit outside its bounds is read as its default).

- **Announcement** (`PUT /api/admin/settings/announcement` with `{ en, fr, es, severity, endsAt, note }`; `POST /api/admin/settings/announcement/unpublish`). Plain text in each language (any may be empty, not all three), up to 500 characters, `info` or `warning`, an optional end in the future. Each publication gets a new id, so writers who dismissed the one before see it; a writer's dismissal is their `announcementDismissedId` setting (`PUT /api/app-status/announcement/dismissal`).
- **Limits** (`PUT /api/admin/settings/limits/:key` with `{ value, note }`, `400 ADMIN_LIMIT_OUT_OF_RANGE` outside the bounds; `POST /api/admin/settings/limits/:key/reset`). Every place that checks one reads it through `AppSettingsService.limit()`: `uploadFileMb` (default 5, 1 to 10) and `uploadVideoMb` (50, 5 to 50) for new attachments, app-import files and the files of a Markdown archive import (the upload route reads at most 50 MB, the import route 10 MB, and the web proxy `client_max_body_size 51m`; reading stored files back, for exports and books, allows the highest value, so lowering a limit never makes an older file unreadable); `importArchiveMb` (50, 5 to 50), the largest Markdown archive (`.zip`) the archive import takes, which the Import page also shows and checks before sending (its routes read at most 50 MB, to a temporary file, and the ingress gives them 51 MiB as for the upload route; lower it on a small server: one import holds one file of the archive in memory at a time, but each archive passes through twice, preview then import); `pushDevices` (10, 1 to 20); `groupMembers` (20, 3 to 50); `sharedDiaryMembers` (20, 2 to 50); `diaryInvitesPerHour` (20, 1 to 100) and `messageRequestsPerHour` (10, 1 to 50), the per-account rate limits of those two routes (`@ThrottleByAppLimit`, read by `AccountThrottlerGuard` on each request). A lower limit applies to new actions only: a group, a shared diary or a writer's devices over it keep what they have and take nothing new, and stored files stay. Sign-in, password, token refresh, PIN and the other rate limits of `RATE_LIMITS` are not editable (security-sensitive), nor are the list and length limits that keep requests and answers small.

### <a id="read-only-maintenance"></a>Read-only maintenance

While it is on, the API refuses every `POST`, `PUT`, `PATCH` and `DELETE` with `503 MAINTENANCE_READ_ONLY` and the admin's message (`MaintenanceGuard`, a global guard after authentication, so a request without a session still gets `401`), except these routes, which `MAINTENANCE_EXEMPT_OPERATIONS` (`thoughty-server/src/common/app-settings/maintenance-exemptions.ts`) lists and `@AllowDuringMaintenance()` marks (a spec checks the two agree):

| Route | Why |
| --- | --- |
| `POST /api/auth/login`, `/api/auth/two-factor/verify`, `/api/auth/two-factor/resend`, `/api/auth/oauth` | signing in, with the second step's code and with Google |
| `POST /api/auth/refresh`, `POST /api/auth/logout` | keeping a session alive, and signing out |
| `POST` and `DELETE /api/content-lock/unlock` | reading locked diaries and entries, and locking again |
| `POST /api/books/export` | downloading a book with a cover of one's own (a read sent as a form) |
| `POST /api/contact` | the Contact page only sends an email |
| `PUT /api/admin/settings/announcement`, `POST /api/admin/settings/announcement/unpublish`, `PUT /api/admin/settings/maintenance`, `PUT /api/admin/settings/limits/:key`, `POST /api/admin/settings/limits/:key/reset` | the admin's own settings, so maintenance can always be turned off |

Every `GET` keeps working (reads, exports and downloads, health checks at `/api/health`, metrics), and open real-time sockets stay open (nothing is written meanwhile, so they carry little). Registration, the composer's autosave, AI requests (which record their usage) and every other write are refused; the web shows a banner to signed-in writers, keeps the composer's text after a refused save and shows the translated error.

**The worker pauses** (the safe default): every job checks `AppSettingsService.whileWritable()` before each run and skips it while maintenance is on, so no email or push goes out and nothing is purged, synced or pre-checked (opt-in emails, the writing reminder on email and devices, time capsules, memoir questions, the recycle bin and account purges, cloud sync and the moderation queue). What came due meanwhile is handled by the first runs after maintenance ends, exactly as after the worker was down for that long (each delivery records what it sent, so nothing goes twice).

**During a migration:**

1. Turn it on: **Admin › App settings › Make Thoughty read-only**, with a message such as "Back by 10:00 UTC" and a note for the log. Or, without the web app: `PUT /api/admin/settings/maintenance` with `{ "readOnly": true, "message": "…" }` as an admin.
2. Wait 30 seconds, so every replica and the worker have read it (the cache's time to live). `SELECT value FROM app_settings WHERE key = 'maintenance';` shows it is stored.
3. Run the migration. Keep the API up: reads go on, and the switch stays reachable.
4. Turn it off: **Turn read-only off** (or `{ "readOnly": false }`). Writes come back within 30 seconds on every replica; the worker sends what came due.

If the API cannot start (a migration failed halfway), the setting is still in the database: insert or delete the `maintenance` row by hand only then (`DELETE FROM app_settings WHERE key = 'maintenance';` turns it off), knowing the admin log will not record it.

## Canary Rollouts

Read the [canary limits](./deployment.md#canary-infrak8soverlaysswirl-cloud-canary) first.

1. Set both image tags, apply, and wait:

   ```bash
   kubectl apply -k infra/k8s/overlays/swirl-cloud-canary
   kubectl rollout status deployment/thoughty-server-canary -n apps
   kubectl rollout status deployment/thoughty-web-canary -n apps
   ```

2. Smoke-test with the override header (`/api/health` is public):

   ```bash
   curl -H 'X-Thoughty-Canary: always' https://thoughty.swirlit.dev/api/health
   ```

3. Shift traffic. Weights are stable/canary, total 100, per request. Reapplying the overlay resets them to 100/0.

   ```bash
   for s in thoughty-api-rollout thoughty-web-rollout; do
     kubectl patch traefikservice "$s" -n apps --type=json \
       -p '[{"op":"replace","path":"/spec/weighted/services/0/weight","value":90},{"op":"replace","path":"/spec/weighted/services/1/weight","value":10}]'
   done
   ```

4. To abort, set the canary weight to `0`, save both canary logs, and run `kubectl delete -k infra/k8s/overlays/swirl-cloud-canary`. The stable routes keep working.

## Real-time Socket

The web app keeps one WebSocket per tab open to `/api/realtime` while public sharing is on ([Architecture](./architecture.md#real-time-updates), [Security](./security.md#real-time-socket)). What carries it:

- **Ingress.** `thoughty-realtime-ingress` (`infra/k8s/base/ingress.yaml`, exact path `/api/realtime` to `thoughty-server:3001`; host, TLS secret and sync wave 1 set by `overlays/swirl-cloud/realtime-ingress-patch.yaml`) has no middleware: the `thoughty-upload-limit` buffering on `/api` is for request bodies, and a WebSocket must take over the connection. Traefik passes `Upgrade` and `Connection` itself and keeps an upgraded connection open with no per-route timeout. The canary IngressRoute has the matching two routes (`components/canary/canary.yaml`, priorities 480 with the override header and 380 through `thoughty-api-rollout`; their hosts in `overlays/swirl-cloud-canary/canary-ingress-patch.yaml`, routes 8 and 9). Traefik's entry point timeouts are the platform's static configuration, not these manifests: after a deploy, check that a socket stays open past a minute (below); if sockets close every 60 seconds, the `websecure` entry point's `respondingTimeouts.readTimeout` cuts them, and it needs `0` (or a value above the token lifetime) for upgraded connections.
- **The web image's NGINX**, where it proxies `/api` itself (standalone, Docker): `location = /api/realtime` (`thoughty-web/nginx.conf`) speaks HTTP/1.1 to the API, passes `Upgrade: $http_upgrade` and `Connection: $connection_upgrade` (a `map`: `upgrade` when asked, else `close`), buffers nothing, and allows 120 seconds without a frame either way (`proxy_read_timeout`, `proxy_send_timeout`); the API pings every 30 seconds, so a socket stays open until its access token expires (15 minutes) and the browser opens the next one. Vite's dev proxy passes it too (`ws: true`).
- **CSP.** `connect-src` lists `wss://$host` beside `'self'` (`thoughty-web/nginx-security-headers.conf`).
- **The `LISTEN` connection.** Each API replica opens one PostgreSQL connection of its own, outside the pool (`application_name` `thoughty-realtime`), to `POSTGRES_HOST` (the primary, never a read replica), with TCP keepalive. Count one per API pod, canary included, when sizing `max_connections`. It must reach PostgreSQL directly: through a transaction-mode pooler (PgBouncer) `LISTEN` is lost. The worker opens none.

Checks: one `LISTEN` connection per API pod (with `psql` on the database, as in [Troubleshooting](#troubleshooting)):

```sql
select pid, client_addr, backend_start, state from pg_stat_activity where application_name = 'thoughty-realtime';
```

A socket through the ingress, with a fresh access token (`$TOKEN`, from `POST /api/auth/refresh`; never paste it in a ticket) and the app's origin; it should answer `101`, then `pong` to `ping`, and stay open past a minute:

```bash
websocat -H 'Origin: https://thoughty.swirlit.dev' --protocol "thoughty.v1, thoughty.auth.$TOKEN" wss://thoughty.swirlit.dev/api/realtime
```

What the logs say: `Real-time notifications connection lost` (warning, with the error and the next wait: 1 s doubling to 30 s) and `Real-time notifications listening again` when the `LISTEN` connection drops and comes back; the browsers are told to read everything again then. `Real-time upgrade failed` (error) is a check that threw (the database not answering); the browser got `500` and retries. `Real-time audience lookup failed` (warning) is the one query a replica runs to find which of its writers an event about a public entry or its author concerns; that push is lost, and the browsers catch up at the next push or poll. Each such event costs every replica with sockets open one indexed query (`user_follows` by its primary key, `entry_comments` by `idx_entry_comments_entry_created`), whatever the number of followers or commenters. While the connection is down, pushes from other replicas do not reach that replica's sockets, and its browsers fall back to the five-minute poll until it is back. Refused upgrades are not logged; the browser retries with backoff and polls meanwhile.

## Troubleshooting

| Symptom | Check |
|---|---|
| Startup failure, DB auth or decryption errors | `kubectl describe externalsecret <name> -n apps`; `CONFIG_ENCRYPTION_SECRET` set. Check names only, never print values. |
| Restarts under load | Liveness fails after a minute of slow `/api/health`. Check node CPU and the 500m / 512Mi limits. |
| `02-deploy` timeout | Argo CD status and hook logs. |
| Messages, the bell, an open entry's comments or the feed's new entries show only after a while, not at once | The real-time socket: [Real-time Socket](#real-time-socket) (the ingress route, Traefik's entry point timeouts, the `thoughty-realtime` connection in `pg_stat_activity`, `Real-time notifications connection lost` in the API log). Polling keeps messages coming meanwhile. |
| Attachment errors | S3 endpoint, bucket, credentials; each `stored_filename` exists in the bucket. |
| AI or cloud provider errors | `OPENROUTER_API_KEY`; OAuth client IDs, secrets, and redirect URIs. |
| SSO fails ("SSO sign-in did not complete" on the sign-in page) | `oauth2-proxy`, the `thoughty-sso` Middleware on the `thoughty-sso-ingress` route, and the `KEYCLOAK_*` values. Local accounts keep working meanwhile. Never trust identity headers alone. |

The worker runs twelve loops, never in API pods:

| Loop | Interval | Error log |
|---|---|---|
| Cloud sync | 60s scan, 5s poll | `Failed to process queued cloud sync jobs` |
| Weekly memoir questions and email | 60s | `Weekly memoir email for user <id> failed` (not retried) |
| "On this day" emails (at most one per writer and local day, only on days with past entries) | 60s | `On this day email for user <id> failed: <error name> <SMTP reply code>` (not retried that day); `Sent <n> On this day emails` after a run that sent some |
| Monthly recap emails (on the 1st of each local month, at most one per writer and local month, skipped for a month with no entries and no past memory) | 60s | `Monthly recap email for user <id> failed: <error name> <SMTP reply code>` (not retried that month); `Sent <n> monthly recap emails` after a run that sent some |
| Check-in reminders (Life tracking; every local day at the chosen hour, sent only when a tracked period ends that day without its value, by email and to the writer's devices) | 60s | `Check-in reminder email for user <id> failed: …`; `Sent <n> check-in reminder emails` after a run that sent some |
| Life tracking repeating log items (`LifeLogRepeatsWorkerService`) | 60s | `Failed to process repeating life log items` |
| Year in review emails (on January 1 of each local year, at most one per writer and local year, skipped for a year with no entries) | 60s | `Year in review email for user <id> failed: <error name> <SMTP reply code>` (not retried that year); `Sent <n> year in review emails` after a run that sent some |
| Writing reminder emails (each local day at the writer's hour, at most one per writer and local day, skipped on a day that already has an entry) | 60s | `Writing reminder email for user <id> failed: <error name> <SMTP reply code>` (not retried that day); `Sent <n> writing reminder emails` after a run that sent some (the diaries' own reminders, rows of `diary_writing_reminders`, run in the same worker right after and are counted in it; their failures log `Diary writing reminder email for user <id> failed: …`). The same run sends the notification to each device that has the reminder ([Web push](#web-push)), counted once per reminder: `Push to a device of user <id> failed: <status or error name>` (not retried that day), `Removed a device of user <id> that its push service no longer knows (404 or 410)`; `Writing reminder for user <id> failed: …` when the writer's settings could not be read (nothing is sent) |
| Time capsules (opened at their local day and hour, emailed once to a verified address; capsules in the recycle bin wait until restored) | 60s | `Time capsule email for user <id> failed: <error name> <SMTP reply code>` (the capsule is open; the email is not retried); `Sent <n> time capsule emails` after a run that sent some |
| Recycle-bin purge (deleted over 30 days, with files) | hourly | `Failed to empty expired recycle bin entries` |
| Account purge (accounts deleted over `ACCOUNT_PURGE_AFTER_DAYS`, default 30), after removing expired sign-up requests, expired sessions (`refresh_tokens` past `expires_at`) and account activity older than a year | hourly | `Failed to purge deleted account <id>` (retried next run); `Failed to remove expired sign-up requests` or `Failed to remove account activity events older than a year` (the account purge still runs); `Removed <n> expired sign-up requests`, `Removed <n> account activity events older than a year` |
| Moderation pre-checks and overdue private deadlines (`ModerationWorkerService`) | 60s | `Moderation pre-check failed` / `Failed to settle overdue moderation deadlines` |

A sync lease older than 15 minutes is requeued on the next scan, or failed after 3 attempts. Inspect before changing data:

```sql
select id, provider, status, attempt_count, locked_at, last_error
from cloud_sync_jobs order by updated_at desc limit 20;
select user_id, next_delivery_at from memoir_programs
where status = 'active' and next_delivery_at <= now() limit 20;
select user_id, next_send_at, last_sent_on from on_this_day_emails
where enabled and next_send_at <= now() limit 20;
select user_id, next_send_at, last_sent_on from monthly_recap_emails
where enabled and next_send_at <= now() limit 20;
select user_id, next_send_at, last_sent_on from year_review_emails
where enabled and next_send_at <= now() limit 20;
select tc.id, tc.user_id, tc.open_at from time_capsules tc join entries e on e.id = tc.entry_id
where tc.opened_at is null and tc.open_at <= now() and e.deleted_at is null limit 20;
```

Memoir, "On this day", monthly recap, year in review, writing reminder or time capsule rows that stay due mean the worker is down or failing (rows of deleted accounts stay due until the account purge removes them, and are never sent). The opt-in email logs carry only the user ID, never the address or entry text; an SMTP error's message is left out because it can quote the address. A capsule opens within a minute of its time, and the journal list shows it open from the next read on every API replica.

## Email Delivery

Production needs working SMTP (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, and `SMTP_FROM`) for local accounts: sign-up is verify-first and only an emailed link creates the account ([Security](./security.md#authentication-and-sessions)), and password reset, verification resends and email 2FA send mail too. Without it, `POST /api/auth/register` answers `503 EMAIL_DELIVERY_NOT_CONFIGURED` for every address and the sign-up page shows "Email delivery is not set up on this server."; SSO, Google sign-in and existing accounts keep working. Outside production (`NODE_ENV` other than `production`) a server without SMTP signs new accounts in at once instead, for development.

Production sends through the platform's mail relay (`mail-relay` in `infra`, Postfix), which forwards to **Resend**, the provider Swirl Cloud and Odoo already use, by the existing SMTP code. Thoughty has its own relay login, which may send only as `thoughty@swirlit.dev`: Swirl Cloud's onboarding created it (`scripts/configure-application-data.py --mail`) and stored it in Vault `apps/thoughty/prod/mail` (`host`, `port`, `username`, `password`, `from_address`). The `thoughty-mail` External Secret (`infra/k8s/overlays/swirl-cloud/external-secrets.yaml`) maps them to `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` and `SMTP_FROM` (`Thoughty <thoughty@swirlit.dev>`); the API and the worker list it after `thoughty-app` in their `envFrom`, so it wins over any SMTP keys left in `apps/thoughty/app`. The relay listens on port 587 inside the cluster without TLS and forwards over TLS; only the `apps` namespace reaches it. A changed login reaches the pods' secret within the hour (`refreshInterval: 1h`); the API and the worker read it at start, so restart both then (`kubectl rollout restart deployment/thoughty-server deployment/thoughty-cloud-sync-worker -n apps`). For reference, the keys a direct provider login would take:

| Key | Value |
| --- | --- |
| `SMTP_HOST` | `smtp.resend.com` |
| `SMTP_PORT` | `587` (STARTTLS; the seeded value) or `465` (implicit TLS): Resend serves both and the API supports both. It reads the port as a number and uses implicit TLS on 465 only; a value that is not a port number from 1 to 65535 turns email delivery off, with `SMTP_PORT is not a port number from 1 to 65535: email delivery is off` in the API and worker logs |
| `SMTP_USER` | `resend` |
| `SMTP_PASS` | a Resend API key with **Sending access** only, restricted to the sending domain; it is a secret and lives only in Vault, never in a ConfigMap, `infra/onboarding.json` or the repository |
| `SMTP_FROM` | the sender, e.g. `Thoughty <name@domain>`, on a domain verified in Resend (SPF and DKIM records in its DNS); mail from an unverified domain is refused |

The Contact page's form (`POST /api/contact`) emails each message, as plain text with the visitor as reply-to, to `CONTACT_EMAIL`, a non-secret setting in the `thoughty-config` ConfigMap (`contact@swirlit.dev` in `infra/k8s/base/configmap.yaml` and the Swirl Cloud overlay; the API uses that address too when the setting is unset or blank). It goes through the same SMTP settings and nothing is stored, so a message the mail server refused is lost: the visitor sees "Your message could not be sent" (`502 CONTACT_NOT_SENT`) and the API logs `Contact message not sent: <error name> <SMTP reply code>`. Without SMTP, or with a `CONTACT_EMAIL` that is not an address (logged at start as `CONTACT_EMAIL is not an email address: the Contact form is off`), the form answers `503 CONTACT_NOT_CONFIGURED`. To change the inbox, edit the ConfigMap and restart the API.

To check, register a new local account on production (or ask for a password reset) and look for the email and for the `… email not sent` lines below; Resend's dashboard lists every message it accepted or refused. A new key: create it in Resend, put it in Vault, restart the API and the worker once the secret has it, then revoke the old one.

The API sends sign-up emails in the background, so a mail server that refuses them does not change the answer. A rollout waits for the emails still being sent before the pod stops ([Deployment](./deployment.md#shutdown)). Look for `Sign-up link email not sent: <error name> <SMTP reply code>` and `Sign-up notice email not sent: …` in the API logs; like the opt-in email logs they never carry the address or the link. A writer who gets no email can ask again from the "check your email" step once a minute (at most five emails per address until its request expires after 24 hours). Pending sign-ups are in `sign_up_requests`; a row without a `token_hash` belongs to an address that already has an account:

```sql
select email, token_hash is not null as pending, sent_count, last_sent_at, expires_at
from sign_up_requests order by last_sent_at desc limit 20;
```

## Web push

The writing reminder reaches writers' devices as a notification when the API and the worker have a VAPID key pair (RFC 8292), the identity the browsers' push services check each message against. Without it, Profile says "Reminders on devices aren’t available on this server.", `POST /api/push-subscriptions` answers `503 PUSH_NOT_CONFIGURED`, and the worker sends no push (emails go on as before). The three keys are in Vault `apps/thoughty/app` (standalone: `secret/thoughty/app`, [Standalone Vault](./standalone-vault.md)):

| Key | Value |
| --- | --- |
| `WEB_PUSH_VAPID_PUBLIC_KEY` | the public key printed by `npx web-push generate-vapid-keys` (base64url, 87 characters); the API gives it to browsers, which subscribe with it |
| `WEB_PUSH_VAPID_PRIVATE_KEY` | the private key printed with it (base64url, 43 characters); a secret, in Vault only |
| `WEB_PUSH_SUBJECT` | a contact the push services can reach the operator at: `mailto:` and an address, or an `https:` URL |

The owner generates the pair once, on any machine with Node.js, and stores it without printing it elsewhere: `npx web-push generate-vapid-keys --json` prints `{"publicKey":"…","privateKey":"…"}`; then `vault kv patch secret/apps/thoughty/app WEB_PUSH_VAPID_PUBLIC_KEY=<publicKey> WEB_PUSH_VAPID_PRIVATE_KEY=<privateKey> WEB_PUSH_SUBJECT=mailto:<address>` (`patch` keeps the other keys). The `thoughty-app` External Secret copies them within its hour, and the API and the worker read them at start, so restart both once the secret has them (`kubectl rollout restart deployment/thoughty-server deployment/thoughty-cloud-sync-worker -n apps`). Keep the pair: a new one stops every device until each writer turns **Writing reminder on this device** on there again (their browsers hold subscriptions for the old public key, which the push services then refuse). Agents cannot set or deploy them.

Messages go from the worker to the browser vendors' push services over HTTPS (Firebase Cloud Messaging `fcm.googleapis.com`, Mozilla `updates.push.services.mozilla.com`, Windows `*.notify.windows.com`, Apple `*.push.apple.com`); the cluster's egress must allow them. None can be checked from a developer container: once deployed, turn the reminder on in a browser, set its hour to the next hour with no entry that day, and wait for it; the worker logs a failure per device (`Push to a device of user <id> failed: <status>`), and a device whose subscription the push service dropped is removed with its own line. The writers' devices:

```sql
select user_id, browser, system, split_part(endpoint, '/', 3) as push_service, created_at
from push_subscriptions order by created_at desc limit 20;
```

## Backup and Recovery

| Objective | Target |
|---|---|
| RPO | 15 minutes for PostgreSQL; 1 hour for attachments |
| RTO | 4 hours |
| Retention | 35 daily dumps, 7 days of WAL, 35 days of attachment versions |
| Drills | quarterly, outside production |

The `postgres-backup` CronJob runs at 02:15 UTC. It uploads `base/thoughty-postgres-<timestamp>.dump` and `.sha256` to `POSTGRES_BACKUP_BUCKET`, then deletes the dumps (and their checksums) older than `POSTGRES_BACKUP_RETENTION_DAYS`, 35 days, read from the names' timestamps. The Privacy Policy tells writers that deleted data can stay in a backup for up to 35 days and that backups and attachments are kept in the European Union, so keep both buckets there and change the retention only with the policy's text (`privacyRetentionBackups` in `thoughty-web/src/utils/translations.transparency.ts`). `infra/scripts/test-onboarding.py` runs the upload script against a stub `aws`. Standalone also uploads WAL to `wal/` every minute; the job does not prune it, so give `wal/` a 7-day lifecycle rule. Production PostgreSQL point-in-time recovery belongs to the platform. Attachment buckets need versioning, encryption, and delete protection. Keep `CONFIG_ENCRYPTION_SECRET` restorable on its own.

Enable production backups: fill `apps/thoughty/backup`, set `POSTGRES_BACKUP_ENDPOINT`, `POSTGRES_BACKUP_BUCKET` and `POSTGRES_BACKUP_REGION` in `configmap-patch.yaml` to a bucket in the European Union, remove `suspend: true` from `postgres-backup-patch.yaml`, commit, then test with `kubectl create job --from=cronjob/postgres-backup backup-test -n apps`.

Restore:

1. Stop the worker if data loss can spread; its purge deletes for good. Commit `replicas: 0`, because self-heal reverts `kubectl scale`.
2. Pick a restore point and the matching attachment versions.
3. Download the dump as `thoughty-postgres.dump` (the name the checksum expects) and run `sha256sum -c`.
4. Restore into an isolated database: `pg_restore --no-owner --no-acl -d <db> thoughty-postgres.dump`.
5. Restore attachments and secrets. Run migrations if needed.
6. Compare row counts (`users`, `entries`, `entry_revisions`, `attachments`) and download three attachments.
7. Switch workloads to the restored data only after that passes. Rotate exposed credentials.
8. Record the timeline, restore point, data loss, and evidence.

Follow-ups: automate the attachment inventory check, alert on missed backups and WAL failures, and decide on a cross-region standby.

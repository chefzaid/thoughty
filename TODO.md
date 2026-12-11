# TODO

Active backlog for Thoughty. Shipped features are documented in [docs/features.md](docs/features.md); historical completed tasks and bug logs remain in Git history (last full archive at commit `803bdd58`).

---

## Bugs to fix

- [ ] `thoughty-server/src/modules/shared-diaries/shared-diary-realtime.integration.spec.ts` › `"announces nothing of a sealed time capsule or a locked entry"` fails intermittently in `04-postgres` (2026-12-11, pipelines 3663 and 3683). The test sends an `activity` marker and expects it before any diary event, but `diaryEntries` notifications run a DB lookup (`RealtimeAudienceService`) before reaching the socket while the marker goes straight out, allowing a legitimate diary event to arrive after the marker. Fix the ordering guarantee (e.g., route the marker through the same audience path or await each expected diary event before sending the marker), not timing. *(found by: Coding Agent)*

---

## Needs Input

Decisions and owner infrastructure actions that cannot advance without the owner. Answer under an item (or reply `done` once configured) and the next agent run applies it and removes the entry.

### Decisions needed

- [ ] **Weighted date score formula** *(task: Aeons - Life ERP › Calculations & Formulas; asked by: Coding Agent)*
  - How should the Example Setup's **weighted date score** (Socials / Dating) be calculated in the starter template? The template currently has Love life (monthly 1–5), Dates (monthly number), and Matches (yearly number).
  - Options:
    - (a) Average date ratings weighted by monthly date count (requires a Dates log with a rating field fed into a log metric).
    - (b) A fixed blend formula such as `0.6 * [Love life] + 0.4 * min([Dates], 5)` with chosen weights.
    - (c) Omit it from the template, since writers can author their own formulas.
  - Answer:

### Owner infrastructure & CI actions

- [ ] **Confirm `02-test: [web]` and SonarQube quality gate pass on `main`** — `02-quality` passes since 2026-12-06, and the 2026-12-10 fixes (`nodeBlob.ts` + 8 new-code Sonar issues) addressed the web test coverage drop. Confirm the next `main` pipeline has `02-test: [web]` green and the SonarQube quality gate passing. *(task: CI quality gate)*
  - Answer:
- [ ] **Enable production EU backups and bucket regions** — Privacy Policy states attachments and DB backups stay in the EU for 35 days. In `infra/k8s/overlays/swirl-cloud/configmap-patch.yaml`, replace `us-east-1` placeholders for `S3_*` and `POSTGRES_BACKUP_*` with EU buckets, populate Vault `apps/thoughty/backup`, remove `suspend: true` in `postgres-backup-patch.yaml`, render with `kubectl kustomize`, and run a test backup job (`docs/operations.md` › Backup and Recovery). *(task: Production backups)*
  - Answer:
- [ ] **Render and verify real-time WebSocket on `swirl-cloud`** — Render `kubectl kustomize infra/k8s/overlays/swirl-cloud` and `infra/k8s/overlays/swirl-cloud-canary` to verify `thoughty-realtime-ingress` (`/api/realtime`, wave 1) and canary routes 8–9. After deploy, test with `websocat` (`docs/operations.md` › Real-time Socket) that a socket stays open past 60 s (adjust Traefik `websecure` `respondingTimeouts.readTimeout` if it drops at 60 s). *(task: Real-time WebSocket)*
  - Answer:
- [ ] **Configure Vault `apps/thoughty/unleash`, scan, and deploy Unleash** — Run `infra/scripts/configure-gitlab.sh` (or onboarding) to create `apps/thoughty/unleash` so `thoughty-unleash` ExternalSecret syncs; render `swirl-cloud` and `ha` overlays; Trivy-scan `unleashorg/unleash-server:8.3.1@sha256:025cd8b0…` (amd64/arm64) and record in `docs/security.md`; configure toggles (`ai`, `bookConverter`, `cloudSync`, `publicSharing`), store `FEATURE_FLAG_PROVIDER_TOKEN` in `apps/thoughty/app`, and verify RO rootfs + `/ready` (`docs/operations.md` › Unleash). *(task: Feature flag provider)*
  - Answer:
- [ ] **Generate VAPID keys in Vault and verify web push delivery** — Generate keys (`npx web-push generate-vapid-keys --json`), store `WEB_PUSH_VAPID_PUBLIC_KEY`, `WEB_PUSH_VAPID_PRIVATE_KEY`, and `WEB_PUSH_SUBJECT` in Vault `apps/thoughty/app` (standalone: `secret/thoughty/app`), render `standalone` and `swirl-cloud` overlays, restart server + worker, and verify browser push delivery (`docs/operations.md` › Web push). *(task: Web push notifications)*
  - Answer:
- [ ] **Load `thoughty-alerts` rules into platform Prometheus** — Add `thoughty-alerts` to `swirl-cloud`'s Prometheus (platform has no Prometheus Operator to auto-load `PrometheusRule`). *(task: Production alerting)*
  - Answer:

---

## Aeons - Life ERP

Personal life-analytics epic built on Thoughty's privacy and entry-centered model ([ADR 0029](docs/adr/0029-life-erp-data-model.md), [ADR 0031](docs/adr/0031-life-tracking-formulas.md)). **Slices 1–15 (including 14b) are complete** — Life tracking is enabled in production, and 9 of the original Example Setup areas (Life, Health, Work, Passions, Friends, Family, Workout, Festivals, Books) are shipped.

### Slice 16 — Exports, Sync & Settings (in progress)

*(Already done in Slice 16: quick capture for metric values/log items, currency setting, CSV/JSON Life tracking exports, and area/full-setup template files.)*

- [ ] **First month of the year setting**: allow configuring the fiscal/year start month alongside time zone, week start, and currency (`Areas & Configuration`).
- [ ] **Partial periods**: record the share of a period covered when tracking starts/ends mid-period (`Metric Types & Scales`).
- [ ] **Remaining exports & cloud sync**: include Life tracking in Excel exports, journal exports, and cloud sync (`Import & Export`).
- [ ] **Single-log template export/import**: export and import an individual log definition without data (and later a community template gallery).

### Logs & Collections

- [ ] **Additional log field types**: duration, frequency, trend, date ranges, locations/places, people (`@name`), and photo/file attachments on log items.
- [ ] **Map view & named saved views** for logs (map view depends on location fields on items).
- [ ] **Deeper entry/log links**: show entries written during a log item's date span, attach receipts to purchase items, and support notes on a period not tied to a single metric.

### Calculations, Charts, Timeline & Goals

- [ ] **Weighted date score** in the Socials / Dating starter template *(waiting: see Needs Input › Weighted date score formula)*.
- [ ] **Simulators**: saved calculators with a settings panel and month-by-month projections (e.g., contractor salary simulator: workable days, leave, daily rate, revenue, fees, employer charges, net pay).
- [ ] **Additional chart types**: stacked, calendar, scatter (beyond correlations), and pie charts, each with an accessible table view.
- [ ] **Monthly recap email Life tracking**: add monthly area scores (requires server-side evaluator per ADR 0031) and money summary once Finances lands.
- [ ] **Projects, focus sprints & weekly reviews**: connect Markdown tasks, focus-mode sprints as metrics, and **Weekly review** entries inside Goals & Habits.

### Health & Socials

- [ ] **Appointments & check-ups with reminders** (Health).
- [ ] **Social events & log items per person/group** (depends on people field in logs) and **relationship quality rating** per life-era relationship span.

### Finances, Assets & Net Worth

- [ ] **Budget periods** with start/end dates and computed month counts.
- [ ] **Multi-source income** per month and per period.
- [ ] **Monthly expenses** by custom categories with detail lines.
- [ ] **Yearly expenses by log choice category** plus starter logs for Gifts, Clothes, and Vehicles.
- [ ] **Savings goals & chart**: savings amount and savings rate (% of income) with totals, averages, and targets.
- [ ] **Recurring bills & subscription inventory** with renewal dates, yearly cost, and renewal/cancel reminders.
- [ ] **Multi-currency conversion** to the writer's main currency at entry date.
- [ ] **Bank CSV/OFX import** with category rules through the preview-first importer.
- [ ] **Accounts & investments** (savings, stocks, pension, insurance, employee savings, cash) with balances over time.
- [ ] **Real estate & loans**: purchase price, loan rate/length, taxes, amortization schedule, improvements, appreciation, market value, and projections.
- [ ] **Physical assets** (vehicles, electronics…) with running costs by type, depreciation, and monthly cost.
- [ ] **Money lent/borrowed & pending cash** with reminders, plus a **money lost** tracker.
- [ ] **Major money events & net worth / FI projection** on the life timeline and net worth chart.

### Templates, Imports, Integrations, AI & Privacy (Life ERP)

- [ ] **More starter templates** (Minimal, Student, Athlete, Freelancer, Parent, Mental Health, Personal Finance) and a **template gallery** to share/download setups.
- [ ] **CSV import templates** (finances, subscriptions, health logs, mood tracking) and **third-party tracker imports** (mood/habit/fitness apps, Goodreads).
- [ ] **External integrations**: Apple Health / Google Fit / Health Connect / wearables; calendar events & entry locations suggested as log items; Life ERP endpoints & webhooks in the public API.
- [ ] **Life ERP AI**: suggest metric values/log items from entries or audio for confirmation; ask questions across life data and entries with citations; Auto Tag on log items; AI-suggested onboarding setup; include area scores/log highlights in AI summaries and weekly reflections.
- [ ] **Life ERP privacy & sharing**: mark sensitive areas (excluded from dashboard/year-in-review, AI privacy mode, PIN lock, future E2E encryption); revocable read-only share links for chosen areas/charts (and practitioner sharing); shared areas between two writers (e.g., household finances).

---

## Product & Platform Backlog

### Admin & AI

- [ ] **Admin console next slices**: full account bans (beyond public-sharing bans) and editing feature flags *(waiting: see Needs Input › Configure Vault `apps/thoughty/unleash`)*.
- [ ] **Whole-journal semantic index**: per-user embeddings (e.g., `pgvector`) so meaning search, duplicate detection, and "ask your journal" cover all entries with citations.
- [ ] **AI cost model per plan**: derive per-feature cost per active user from collected usage telemetry to set quotas and default per-task models.

### Privacy, Trust & Legacy

- [ ] **ADR — end-to-end encryption**: optional zero-knowledge diaries with client-side keys (passphrase + recovery key) and explicit trade-offs for search, stats, sync, books, and AI.
- [ ] **Encrypted diary recovery**: recovery key and optional trusted-contact recovery with clear irreversibility warnings.
- [ ] **Legacy contacts**: designate recipients for chosen diaries/books released after configurable inactivity, repeated check-ins, and contact verification; document deceased-user data policy.
- [ ] **External penetration test** before launching paid plans *(owner step; `/.well-known/security.txt` is already shipped)*.

### Books, Memoir & Growth

- [ ] **Print-on-demand books**: partner integration (hardcover/softcover, bleed/margins/fonts/DPI checks, quote, checkout, order tracking) and ordering extra copies of saved book versions to multiple shipping addresses.
- [ ] **Gift purchases & campaigns**: buy a memoir program or printed book as a gift (message, scheduled seasonal delivery, privacy boundary), add the **gift** option to first-run onboarding and landing/email positioning, and build a referral/gift-back loop.
- [ ] **Family contributions & custom memoir questions**: invited relatives contribute memories/photos (owner-approved) and gift givers/family submit custom questions to the weekly schedule *(depends on Gift purchases)*.
- [ ] **Voice-first memoir**: phone call-in recording/transcription for older writers, and QR codes in printed books playing the original audio from private long-lived links.
- [ ] **Comparison pages**: factual, current comparisons against Day One, Storyworth, and Rosebud linking into matching importers or memoir start.

### Commercial Foundation & Practitioner Tier

- [ ] **Payments & pricing**: choose a payment provider (EU VAT OSS or merchant of record) and market-anchored pricing, confirm France/EU launch market, and replace the placeholder Profile subscription UI with real plan changes, invoices, payment methods, and cancellation.
- [ ] **Plans & entitlements**: enforce Free, Premium, Memoir/Gift, and Practitioner entitlements server-side (with Premium trial and admin controls), add **trial-ending** opt-in email, per-plan support ticket SLAs, and a paid-user status page.
- [ ] **Practitioner tier**: **ADR — practitioner accounts** (client-controlled entry/diary sharing), assigned journaling programs with completion tracking, consented AI session-prep summaries, **HDS-certified health-data hosting** in France, and per-seat practitioner billing.

### Apps, Localization & Integrations

- [ ] **Native mobile apps (iOS & Android)**: offline journaling, Life check-ins, home-screen widgets, sync, and native push notifications (extending PWA reminders).
- [ ] **Desktop app**: offline journaling and sync.
- [ ] **Additional UI languages**: add languages beyond EN/FR/ES (Italian, German, …) by demand.
- [ ] **Synced external calendars**: direct Google Calendar (`calendar.readonly`) and Microsoft Graph (`Calendars.Read`) sync alongside `.ics` import.

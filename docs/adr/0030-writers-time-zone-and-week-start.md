# ADR 0030: The Writer's Time Zone and Week Start

- Status: Accepted
- Date: 2026-12-06

## Context

Until now each part of the app picked a time zone and a week start on its own. The web read the browser's zone for the writer's day (`writersToday`), each opt-in email and reminder kept the zone the browser had when it was saved (changeable in its own section), the check-in reminder did the same, and every week started on Monday: Life tracking's weekly periods (ADR 0029), weekly writing goals, the journal's calendar and the Stats heatmap. A writer in New York with a Sunday-first locale got Monday weeks everywhere, and moving to another zone meant changing five reminders one by one.

The owner answered the Needs Input item on 2026-12-06: "read from browser and use what i said only as default if nothing is provided. also this should be parameterized in profile settings", replacing the earlier "timezone is paris, week start is monday". So Europe/Paris and Monday are the fallbacks, the browser decides by default, and the profile lets the writer choose.

## Decision

### Settings and where they are kept

- **Profile › Time and calendar** has a **Time zone** (this device's, or any IANA zone found by typing in a searchable list) and a **Week starts on** (this device's first day, or Monday, Sunday or Saturday).
- **Week starts**: `monday`, `sunday` and `saturday`. They are the first days CLDR gives for every region but one (the Maldives start on Friday); a browser naming another day counts as giving none. The code works for any start day, so another one is a one-line change.
- **Columns on `users`** (migration `1792972800000-writers-calendar`): `time_zone` and `week_start`, the writer's choice; `device_time_zone` and `device_week_start`, what their browser last reported. Typed columns with checks (`chk_users_week_start`, `chk_users_device_week_start`) rather than `settings` rows, so the reminder workers read them with the user row and the database refuses a week start the app does not know.
- **"Unset" is stored as null.** A null choice follows the device, so a writer who travels gets the clock of the device they write on. Storing the browser's value as the writer's choice would freeze it at sign-up.
- **The device's values are kept apart from the choice.** The server needs a zone and week start for work done without a browser: reminders, the check-in's due periods, counters and writing goals. The web reads the browser (`Intl.DateTimeFormat().resolvedOptions().timeZone`, and `Intl.Locale` week info through `getWeekInfo()` or the older `weekInfo`) and reports it with `PUT /api/config/calendar/device` whenever it differs from what the server last heard. Writing it over the choice would lose the choice; keeping only the choice would leave the server blind while it is unset.
- **In use**: the choice, else the device's, else Europe/Paris and Monday (`effectiveCalendar`, the same rule on both sides).
- **Routes**: `GET /api/config/calendar` (the choice, the device's values and what is in use), `PUT /api/config/calendar` (the choice, each null to follow the device; a zone is stored in its own spelling, `canonicalTimeZone`) and `PUT /api/config/calendar/device`. Unknown zones and week starts are `400 VALIDATION_FAILED`. Both writes lock the writer's row (`FOR UPDATE`), so two changes at once apply one after the other.
- The data download lists the four values with the user, and account erase takes them with the row.

### The web

- `WritersCalendarProvider` reads the settings, reports the device, and keeps the calendar in use in `utils/writersCalendar.ts`, where `writersToday()`, `writersTimeZone()` (which replaced `browserTimeZone()`) and every week the app draws read it. Pages that draw weeks also read the context, so they redraw when it changes; when the zone in use changes every query is read again, and when only the week start does, Life tracking's; after a device report, only what the server moved for it (the reminders, Life tracking), since the pages already read with the browser's calendar.
- Until the settings arrive, the browser's values are used, which is what the server uses too once the report lands.

### Weeks

- **Stored weeks move with the week start.** A weekly Life tracking value is keyed by the day its week starts (ADR 0029). When the week start in use changes, `moveLifeWeeks` moves each weekly value and each note on one to the week of the new start that holds its fourth day, the week it shares most days with (ISO's Thursday rule), in the same transaction. Every stored week starts on the writer's week start, so the move is the same few days for all of them: it never puts two values of a metric on one week, and moving back restores each week exactly. This replaces ADR 0029's earlier plan that stored weeks keep the day they began: with mixed keys, every grid, score, chart and the check-in would have needed a second rule for weeks that no longer start on the week start.
- **A week named by another week start's first day** (a Monday, a Sunday or a Saturday, as a page drawn before a change may still send) is read as the writer's week holding its fourth day, the week the stored values moved to. Any other day is still `400 LIFE_PERIOD_INVALID`.
- **Numbering**: week 1 of a year is the week holding 4 January, whatever the start; a week counts in the year and month of its fourth day. With Monday weeks this is ISO 8601.
- **Writing goals**: an entries-per-week goal counts weeks from the writer's week start (`measureDiaryGoal`); nothing is stored, so nothing moves.

### Reminders

- **Every reminder follows the writer's zone**: the check-in reminder, the four opt-in emails (On this day, the monthly recap, the year in review, the writing reminder), the diaries' own writing reminders and the memoir's weekly question. Their sections lost their own zone field and say which zone they follow; their `PUT` bodies no longer take `timeZone` (the check-in reminder's field went away, as the brief allowed), and their `GET` answers it.
- Each row keeps its `time_zone` column, now the writer's zone kept in step: when the zone in use changes, `moveRemindersTo` sets it on every row and works out each `next_send_at` (`next_delivery_at` for the memoir) at its own hour in the new zone, in the same transaction, and the cloud backups' `cloud_*_sync_time_zone` setting follows too. The delivery workers did not change: they still read the row's zone. Keeping the column avoided a join to `users` in every worker, and a reminder saved before this change keeps working.
- **Migration of existing settings**: nothing is dropped. Each writer's `device_time_zone` starts as the zone their reminders were saved with (the browser's when they saved): the check-in reminder's first, else the one changed last. So every reminder keeps arriving at the same hour until the browser reports another zone. A writer whose reminders had different zones (one picked by hand) has them brought to one zone at the first report: one zone for every reminder is the point of the setting.

## What follows the profile, and what does not

Changed to follow the profile: the writer's day (`writersToday`, so new entries' dates, Highlights, Stats and every `today` sent), every reminder and email above, Life tracking's periods (weekly grids, `periodInRange`, the check-in, scores, counters and the check-in reminder's due rule), weekly writing goals and the Stats heatmap, the journal's calendar view (its first column and Home and End), the weekday lists of Stats (writing times, mood by weekday) and of the year in review, the calendar events' day and import zone, the zone the web sends with the stats, and the zone a new time capsule, a new access token and the cloud backup schedule are saved with (the backups' setting then follows the profile).

Left as they are:

- **A sealed time capsule** keeps the zone it was sealed in, so it opens at the moment the writer planned; a new one takes the writer's zone.
- **An access token** keeps the zone it was made with: its dates are part of what was granted.
- **The weekly reflection** reads the seven days before the writer's day, not a calendar week.
- **The leaderboard's week** is the same for every writer (server time), as one ranking must be.
- **Imported calendar events** keep the week start their own files give for weekly repeats.
- **The memoir's delivery weekday** is chosen by the writer, not derived from the week start.

## Consequences

- One place sets the zone and the week start, and a travelling writer follows their device without doing anything.
- Changing the week start rewrites `period_start` of the writer's weekly values and notes; it is a small update under the writer's lock, and lossless, but it is a write, so the device report only happens when the browser reads something new.
- Two devices with different locales and no choice made would move weekly values back and forth as each reports; the values stay correct either way, and choosing a week start in Profile ends it.
- The e2e mock writer has chosen Monday weeks unless a spec says otherwise, so specs that do not look at weeks keep drawing them as before in an en-US browser.

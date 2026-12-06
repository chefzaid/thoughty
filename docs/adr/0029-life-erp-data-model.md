# ADR 0029: Life ERP Data Model

- Status: Accepted
- Date: 2026-12-03

## Context

The epic **Aeons - Life ERP** (TODO.md) grows Thoughty from a journal into a record of the whole life. Each writer defines three layers:

1. periodic ratings and values, such as Happiness from 1 to 5 every month;
2. logs of events and items with custom fields, such as trips, books and purchases;
3. calculations over the first two, such as formulas, rollups and simulators.

Everything is the writer's own configuration. The Example Setup in the epic (Life, Health, Work, Socials, Finances and others) is one person's configuration that will ship as a template. It is not a schema.

Slice 1 ships the first layer end to end, with ratings and numbers, monthly and yearly. This ADR fixes the model for the whole epic, so later slices add tables and types without rewriting the ones shipped here.

The writer-facing name is **Life tracking** (« Suivi de vie », « Seguimiento vital »). "Life ERP" stays internal: the code, the flag, the API's tags and this ADR use it. "Aeons" is not shown to writers.

## Decision

### Writer-defined tables, not hardcoded ones

Areas, metrics, logs and formulas are rows the writer creates, not columns or enums in the code. The alternatives were:

- a fixed set of life areas;
- one table per kind of data, such as a `workouts` table or a `trips` table.

Both would bake one life into the schema. They would also need a migration for every new thing a writer wants to follow, and they could not honour "nothing is hardcoded to one person's life". Writer-defined tables do carry costs:

- the meaning lives in data, so the API checks each value against its metric's definition;
- templates become data too, and they are seeded rather than migrated.

Both are cheap compared with a schema per life.

### Areas, sub-areas and metrics (shipped)

- **`life_areas`**:
  - columns: `user_id`, `name` (unique per writer, ignoring case), `icon` (an emoji), `color` (`#RRGGBB`), `description`, `position`, `archived_at`;
  - an area is the only row with `user_id`, and everything below it goes with it.
- **`life_sub_areas`**:
  - columns: `area_id`, `name` (unique per area), `position`;
  - they only group metrics inside an area, as Socials groups Dating, Friends and Family;
  - deleting a sub-area keeps its metrics in the area (`ON DELETE SET NULL`).
- **`life_metrics`**:
  - columns: `area_id`, optional `sub_area_id`, `name` (unique among the area's tracked metrics, since slice 4), `help_text`, `type`, `frequency`, `direction` (`higher`, `lower` or `neutral` is better), `min_value`, `max_value`, `unit`, `labels`, `position`, `archived_at`;
  - the database check already lists every type the epic plans: `rating`, `number`, `duration`, `boolean`, `choice`, `frequency`, `trend`, `text`, `counter`, `formula`;
  - it also lists every frequency: `day`, `week`, `month`, `quarter`, `year`;
  - so a later slice adds a type by teaching the API, not by changing the table;
  - slice 1's API accepted `rating` and `number`, monthly and yearly; slice 3's takes every type but `counter` and `formula`, at every frequency ([Metric types and frequencies](#metric-types-and-frequencies-shipped-in-slice-3)); slice 8 added `counter` and slice 9 `formula` ([ADR 0031](./0031-life-tracking-formulas.md)).
- **Limits**: 50 areas per writer, and 20 sub-areas and 100 metrics per area. A create past a limit is refused (`400 LIFE_*_LIMIT_REACHED`), checked inside the insert's transaction so concurrent requests cannot pass it.
- **Order**: `PUT …/order` takes every id of the list once and rewrites `position`. Anything else is `400 LIFE_ORDER_INVALID`.

### Scales and labels

- A **rating** has a whole scale, from `min_value` to `max_value`, 1 to 5 by default, at most 100 steps. Its `labels` hold the words for its values, one per value at most, such as `[{"value": 5, "label": "Excellent"}]`.
- A **number** has an optional range and a unit, and no labels.
- Labels are a small JSONB array on the metric:
  - they are read with the metric, never queried alone, and are bounded by the scale;
  - the web edits them on scales of up to 11 values, where one word per value is practical;
  - longer scales keep only the labels they already have.
- Reusable **scale presets** shared between metrics (shipped in slice 4): see [Scale presets, dates and succession](#scale-presets-dates-and-succession-shipped-in-slice-4).

### Periods

- A value belongs to one **period** of its metric's frequency. It is stored as the period's first day, `period_start DATE`:
  - a month is `2026-03-01`;
  - a year is `2026-01-01`;
  - a quarter is its first month's first day;
  - a week is its first day;
  - a day is itself.
- The API names periods as people do: `2026-03` and `2026` now, then `2026-Q1`, `2026-03-02` and so on. One `periodStartOf` and `periodNameOf` pair converts, and refuses any other shape or a year outside 1900 to 2100 (`400 LIFE_PERIOD_INVALID`).
- Periods are **calendar periods in the writer's own calendar**, not instants, so a stored period never moves with a time zone. The zone decides only which period is *current*: the grid's latest year, and later what a check-in asks for. It uses the writer's day: today in the writer's time zone through `writersToday`, as the rest of the app does (the profile's zone, else the browser's; [ADR 0030](./0030-writers-time-zone-and-week-start.md)). A `DATE` was chosen over a timestamp for exactly this.
- **Week start**: a week is keyed by the day it starts on, the writer's week start (Monday unless the profile or the browser says otherwise; [ADR 0030](./0030-writers-time-zone-and-week-start.md)). Changing the week start moves every stored week, and the notes on it, to the new week holding its fourth day, in the same transaction (ADR 0030 › Weeks): the earlier plan that stored weeks keep the day they began was dropped, since every grid, score and the check-in would have needed a second rule. The first month of the year (a later setting) is a grouping for averages, not a key.
- **Names** (slice 3): a day is `2026-03-05`, a week the day it starts on (`2026-03-02` with Monday weeks; a week named by a Monday, a Sunday or a Saturday is the writer's week holding its fourth day, any other day is `400 LIFE_PERIOD_INVALID`), a month `2026-03`, a quarter `2026-Q1`, a year `2026`.

### Values: no data, zero and not applicable

- `life_metric_values` holds one row per metric and period (`UNIQUE (metric_id, period_start)`).
- **Typed columns** are used rather than one JSON value:
  - `number_value NUMERIC(20,6)` carries ratings, numbers, durations (in a base unit), yes/no (0/1) and counters;
  - `not_applicable BOOLEAN` marks a period that does not apply;
  - a check keeps the two apart (`not_applicable = (number_value IS NULL)`).
- Later types add their own nullable column next to these, each with a check tied to the metric's type:
  - `text_value` for text metrics and free notes (slice 3);
  - `choice_value` for choice metrics, keyed to the metric's options (slice 3; frequency and trend went to `number_value` instead, see below);
  - `covered_share` for partial periods.
- **Why typed columns, not one JSON blob:**
  - averages, distributions, min and max, correlations, formulas and rollups can all run in SQL over `number_value` with ordinary indexes and `NUMERIC` precision, with no casting out of JSON on every read;
  - the database enforces the shape: one value per period, a number or not applicable, never both;
  - a JSON blob cannot carry those checks;
  - adding a column for a new type is one cheap migration;
  - an EAV table (one row per value per type) would spread one value over several rows for no gain.
- The three states never mix:
  - **No data**: no row. An empty cell, typed as nothing, `-` or `?`, removes the row (`DELETE …/values/:period`). Averages and counts leave it out.
  - **Zero**: a row with `number_value = 0`. It is a real measurement and counts.
  - **Not applicable**: a row with `not_applicable = true`, typed `n/a`, `na` or the language's own word (« s.o. » in French). An example is a job rating in a month without a job. It is left out of averages, like no data, but it is not *missing*, so a later check-in will not ask for it. Start and end dates on metrics and areas (slice 4) do the same for whole spans.
- A value outside the metric's range, a rating that is not a whole step, or more than six decimals is refused (`400 LIFE_VALUE_OUT_OF_RANGE`), and so is anything beyond ±10¹² (`400 VALIDATION_FAILED`). The web catches the same cases first and says why, in the writer's language.

### Versioning a metric

A change that would make recorded values mean something else is not an edit.

- **Cosmetic changes** apply in place. These are the name, help text, labels, unit, direction and sub-area. Past values read the same, and a rename keeps the whole history.
- **Type and frequency** stay as they are once a metric has values (`409 LIFE_METRIC_HAS_VALUES`); the web disables both fields and says why. Turning a monthly 1 to 5 rating into a weekly number would leave every stored value wrong.
- **Scale and range** may change only if every value still fits (`409 LIFE_METRIC_VALUES_OUT_OF_RANGE`). Widening 1 to 5 into 1 to 10 is allowed. Narrowing it under recorded values is not.
- **A real change of definition** (shipped in slice 4) is a new metric that **succeeds** the old one:
  - the old metric is archived with its values and its definition;
  - a new metric gets `replaces_metric_id` pointing to it;
  - charts and averages join the two series end to end, each read with its own definition;
  - a rescale, such as mapping 1 to 10 onto 1 to 5, happens only when the writer asks for it, with the rule stated, and is never silent.
  This keeps every stored value tied to the definition it was recorded under without a history table of definitions.
- **Archive and delete**:
  - an archived metric keeps its values and is read-only (`409 LIFE_METRIC_ARCHIVED` on a value write), left out of the grids and listed under its area's archived metrics;
  - an archived area is only filed away: it keeps its metrics and values, still opens, and is listed apart;
  - deleting a metric or an area removes its values, after the web asks first.

### Metric types and frequencies (shipped in slice 3)

- **Frequencies**: every one the table allows: `day`, `week`, `month`, `quarter` and `year`.
- **Types**, each with what its definition holds (checked by `resolveDefinition`, `400 LIFE_METRIC_SCALE_INVALID` otherwise):
  - `duration`: its **unit of time** in `unit` (`minutes`, `hours`, `days`, `weeks`, `months` or `years`, hours unless given) and an optional range from zero. The value is the amount in that unit, so "12 months" stays 12 and a night of 7 h 30 is 7.5. The unit is the base unit the ADR asked for: a fixed base such as minutes would make months and years inexact. Like the type, the unit stays as it is once the metric has values (`409 LIFE_METRIC_HAS_VALUES`).
  - `boolean` (yes or no): 1 or 0 in `number_value`, so a share of yes is an average.
  - `frequency` (how often): a fixed scale from 0 (Never) to 4 (Many) in `number_value`.
  - `trend`: a fixed scale from -2 (`--`, much worse than before) to 2 (`++`, much better) in `number_value`.
  - `choice`: 2 to 20 **options** the writer writes, kept in `labels` as `{ value, label }` where `value` is the option's **key**, a whole number from 1 that never changes: renaming an option keeps every value recorded with it. The value is that key, in `choice_value`. Options keep the order given. Removing an option that values still use is `409 LIFE_METRIC_VALUES_OUT_OF_RANGE`, like a narrower range.
  - `text`: up to 500 characters per period in `text_value`, under the privacy blur like every value.
- **Why frequency and trend are numbers, not choices** (a change from the plan above): their scales are fixed and ordered, the same for every metric of the type, so they need no options of their own, and an average or a distribution of "how often" or of a trend means something. In `number_value`, slice 5's averages, distributions and charts take them as they take ratings. A choice is nominal (Solo, Partner, Friends): its keys are kept out of `number_value` so no sum or average ever takes them in. The words of yes or no, how often and the trends come from the reader's language, not from the metric, so a metric reads in French and in Spanish alike.
- **The value columns**: `choice_value INTEGER` and `text_value VARCHAR(500)`, and the check now reads: a row that does not apply holds none of `number_value`, `choice_value` and `text_value`; any other row holds exactly one (`LifeErpValueTypes1792540800000`). Which column suits the metric's type is the API's check (`400 LIFE_VALUE_OUT_OF_RANGE`): a check cannot read the metric's row.
- **The API**: `PUT …/values/:period` takes `value` (a number, or a choice's key) or `text`, or `notApplicable`; the answer and the list carry `value` and `text`. A metric of the writer's own added while applying a template stays a rating or a number, the types with nothing else to set.
- **The grids** (web): the daily metrics share one month at a time, a row per day and a column per metric, with the months before and after a button away; a weekly metric has a row per year and a column per week (1 to 53, from the writer's week start; week 1 holds 4 January, as ISO numbers weeks; week 53 only in the years that have one); a monthly one a column per month; a quarterly one a column per quarter; the yearly ones share one row of years. Every cell is a text field read out with its metric and period in full (Sleep, week 10 of 2026, from 2 March 2026) and described by its metric's legend, the words it takes (1 Push · 2 Pull, Yes · No, -- Much worse…), so a screen reader hears what to type. A cell takes a number (a duration in hours also `7:30` or `7h30`), or a word: an option's word, the start of only one, or its number in the list; yes and no in English, French or Spanish; a trend's mark, a number from -2 to 2 or its word. A trend's lone `-` is its mark for worse, not no data.

### Scale presets, dates and succession (shipped in slice 4)

Migration `1792627200000-life-erp-scales-dates-succession`.

- **Scale presets** (`life_scales`: `user_id`, `name` unique per writer ignoring case, whole `min_value` and `max_value` at most 100 apart, `labels`; 50 per writer, `400 LIFE_SCALE_LIMIT_REACHED`):
  - a rating points to one with `life_metrics.scale_id` and keeps a **copy** of its range and words in its own columns, written again in the same transaction whenever the preset changes. This replaces the plan above (labels read from the preset): every value stays checked against the metric's own definition, the download and the grids read one place, and deleting a preset (`ON DELETE SET NULL`) leaves its ratings its words as their own, with nothing to copy;
  - a preset's new range must hold every value of its ratings (`409 LIFE_METRIC_VALUES_OUT_OF_RANGE`); only a rating follows one (`400 LIFE_METRIC_SCALE_INVALID`), and another writer's is `404 LIFE_SCALE_NOT_FOUND`. Changing a metric's type lets its preset go;
  - `GET` and `POST /api/life/scales`, `PATCH` and `DELETE /api/life/scales/:id`; the web lists them under **Scales** on `/life` and offers them in a rating's form;
  - **templates** (version 3) name their shared scales in each language. Applying one adds the scales its created ratings use to the writer's presets, or uses theirs of the same name when the range is the same (their words then win), while there is room under the limit; past it, ratings keep the words as their own and nothing is refused. The undo takes back the presets it created that no metric uses (`scaleIds`, `removedScales`).
- **Start and end dates** on areas and metrics (`starts_on`, `ends_on`, `DATE`, either may be empty; `chk_*_dates`; `400 LIFE_DATES_INVALID` for an end before the start or a year outside 1900 to 2100):
  - typed, or taken from a life era (`era_id`, `ON DELETE SET NULL`). The era is referenced: `LifeErasService.update` moves the dates of the areas and metrics that follow it in the same transaction (`followLifeEra`), so reads need no join; once the era is deleted, they keep its last dates as their own. Typing dates, or `eraId: null`, lets the era go;
  - a metric is tracked within its own dates **and** its area's (the later start, the earlier end);
  - a period is tracked when any of its days falls within the dates. Periods outside are **not missing**: the averages (slice 5) and later check-ins leave them out. Values may still be recorded there: dates never delete anything, and a value kept outside them can still be changed;
  - the web hatches the periods outside, with no field, shows only the years the dates touch, and says the dates under each grid and in the lists.
- **Succession** (`replaces_metric_id`, `uq_life_metrics_replaces`: one successor at most; `ON DELETE SET NULL`):
  - `POST /api/life/metrics/:id/successor` takes a whole new definition and `startsOn`. In one transaction, the old metric is archived (`409 LIFE_METRIC_ARCHIVED` if it already was, `409 LIFE_METRIC_SUCCEEDED` if it has a successor) and ends the day before (or keeps an earlier end); the new one takes its place (`position`, and its sub-area unless given) from `startsOn`, which must leave the old one at least a day (`400 LIFE_DATES_INVALID`);
  - **names** are unique among an area's tracked metrics only (`uq_life_metrics_area_name … WHERE archived_at IS NULL`), so a successor keeps the name. Restoring an archived metric whose name is taken is `409 LIFE_METRIC_NAME_TAKEN`. Templates still merge by name over every metric, archived ones included;
  - the answers carry `replacesMetricId` and `replacedByMetricId`. When both metrics are tracked as often, the successor's grid shows the predecessor's values greyed and read-only before it starts, in the predecessor's own words; otherwise the list says what it continues. No value is converted: a rescale stays a later choice the writer makes, with the rule stated;
  - slice 5's averages and charts join the two series end to end when they share a scale and frequency, and otherwise keep each apart, read with its own definition ([Scores and charts](#scores-and-charts-shipped-in-slice-5)).
- **The data download** carries `startsOn`, `endsOn` and `eraId` on areas and metrics, `scaleId` and `replacesMetricId` on metrics, and the presets in `lifeErpScales`. Account erase takes the presets through `life_scales.user_id`.

### Scores and charts (shipped in slice 5)

- **Computed in the browser, not served.** The area page already reads every value of its metrics, archived predecessors included (`GET /api/life/areas/:id/values`), for its grids; the scores are worked out from that same list (`lifeStats.ts`), with no new route, table or cache. The alternatives were SQL aggregates behind a scores route, or stored rollups. Chosen because:
  - the rules that decide what counts live in one place: `periodInRange` and `rangeOf` (the web's, since slice 4) already decide which periods the grids hatch, so a period hatched is never missing, with no second copy in SQL to keep in step;
  - the scores follow each value as it is typed, with no round trip or invalidation;
  - the data is small and bounded: 100 metrics an area, one row per period (a daily metric holds about 365 a year), which the grids already render;
  - nothing is stored, so the data download and account erase do not change.
  The typed `number_value` column still lets them run in SQL (see above) once a feature needs scores across areas or without the page: dashboards, area and life scores, goals, the year in review, check-ins and correlations. The same rules then move to the server: `lifeStats.ts` is pure functions over the API's rows, with nothing of React.
- **What counts**:
  - **averages, lowest and highest** take the numeric values only: no data (no row) and not applicable are left out. A choice has no average: its option chosen most is shown with its share. Texts have no scores;
  - **missing** is a tracked period (`periodInRange` of the metric's dates and its area's) that is over, has no row and comes after the metric's start, or its first value when it has no start. The current period is never missing. Not applicable is not missing;
  - **years**: a period counts in its own year, a week in its fourth day's (ISO's Thursday rule, whatever the week start), as the weekly grid's rows;
  - **shares**: the share of periods with a value at each score or option, for ratings (scales of up to 11 values), yes or no, how often, trends and choices; not for numbers and durations, which are not on a list of values;
  - **runs**: the longest run of consecutive periods (at least two) better than the series' all-time average, and worse, the way the metric's direction says; for yes or no, the better and the worse answer. A period without a value breaks a run. A metric where neither way is better has no runs.
- **Succession**: a metric and the metrics it succeeds with the same type, frequency, range, unit and options are **one series**: averages, runs and charts join them end to end, a period recorded under both counting once (the newer). A predecessor on another scale or frequency keeps its **own series**, shown apart under the successor with its definition; no value is converted, as decided in slice 4.
- **Heatmap colours** in the grids: a value is placed on its metric's scale (a rating's, how often's, a trend's, yes or no's, a number's or a duration's range when it has both ends, else its lowest to highest value recorded) in five levels. When the metric says which way is better the colour says how good it is, orange (worse) to blue (better), so better is always the same colour; otherwise violet shades say only how high. Both palettes are colour-blind safe and keep text contrast above 4.5:1 in both themes. Colour never carries meaning alone: the value is in the cell, a bar under it as long as its level says the same (thicker in high contrast), and a key above the grids explains both, read out as one sentence. The privacy blur takes the colours away.
- **Charts** (`LifeTrendChart`, SVG like Stats' mood line): a metric's values over time with its yearly average (daily and weekly metrics as monthly averages), and the area's metrics sharing a scale charted together by year. Each is an image named by its title and described by each line's range and latest value, with **Show as table** for the same values; lines differ by colour, dashes and marker shape. The charts, the scores and their tables are under the privacy blur; quiet mode leaves out how many values, not applicable and missing periods there are.

### Logs, fields and items (shipped in slice 6)

Migration `1792713600000-life-erp-logs`.

- **`life_logs`**: belongs to an area. Columns: `name` (unique in the area ignoring case, `uq_life_logs_area_name`), `icon`, `position`, `archived_at`. The optional template key of the plan was left out: templates merge by name, as for areas and metrics, so nothing needs to remember where a log came from.
- **`life_log_fields`**: belongs to a log. Columns: `name` (unique in the log ignoring case), `type`, `min_value`, `max_value`, `unit`, `labels`, `position`, the definition columns of a metric. The check lists every type the epic plans (the metric types, `date`, `date_range`, `location`, `money`, `link` and `people`); slice 6's API takes `rating`, `number`, `boolean`, `choice`, `text`, `date`, `money` and `link`:
  - a rating, a number, yes or no, a choice and a text are checked as a metric's definition is (`resolveDefinition`, `400 LIFE_METRIC_SCALE_INVALID`): a choice's options keep their keys through renames;
  - an amount of **money** is a number whose `unit` is its currency (one currency per field: `$` in English and `€` in French and Spanish from the templates until the currency setting lands; converting currencies is a later item);
  - a **day** and a **link** take no range, unit or words. A link is `http` or `https` only, so the page never opens anything else;
  - once items fill a field, its type stays as it is (`409 LIFE_LOG_FIELD_HAS_VALUES`) and its range and options must hold every value (`409 LIFE_METRIC_VALUES_OUT_OF_RANGE`), as for metrics.
- **`life_log_items`**: belongs to a log. Columns: `title` (an item needs a name, such as a trip's city or a book's title; not in the plan), `status` (`wishlist`, `planned`, `in_progress`, `done` by default, `abandoned`), `occurred_on` and `ended_on` (`DATE`, both optional; an end needs a start and comes after it, `chk_life_log_items_dates`, `400 LIFE_DATES_INVALID`). The planned `position` was left out: items are listed by day, the latest first, and those without a day by title.
- **`life_log_item_values`**: one row per item and field (`UNIQUE (item_id, field_id)`), in the **typed columns of `life_metric_values`** plus `date_value DATE`, exactly one set (`chk_life_log_item_values_kind`). A field an item leaves empty has no row; there is no "not applicable" for an item: a field that does not apply is left empty. A rating, a number, yes or no and an amount are in `number_value`, a choice's key in `choice_value`, words and links in `text_value`, a day in `date_value`, so a year × month count or a sum is a plain `GROUP BY`.
- **Limits**: 20 logs per area (archived ones included), 30 fields per log, 5,000 items per log, under advisory locks as for metrics (`400 LIFE_LOG_LIMIT_REACHED`, `LIFE_LOG_FIELD_LIMIT_REACHED`, `LIFE_LOG_ITEM_LIMIT_REACHED`).
- **Archive and delete**: an archived log keeps its items as they are (`409 LIFE_LOG_ARCHIVED`); its fields can still be renamed. Deleting a log takes its fields and items; deleting a field takes every item's value for it. Everything goes with the area, and so with the account.
- **The API**: `GET` and `POST /api/life/areas/:id/logs` (a log with its first fields), `PATCH` and `DELETE /api/life/logs/:id`, `POST /api/life/logs/:id/fields`, `PATCH` and `DELETE /api/life/log-fields/:id`, `GET` and `POST /api/life/logs/:id/items`, `PATCH` and `DELETE /api/life/log-items/:id`. An item's `values` are `{ fieldId, value | text | date }`; on a change, the values sent replace those fields' (one with none clears it) and the others stay. A field of another log is `404 LIFE_LOG_FIELD_NOT_FOUND`, a value its field does not take `400 LIFE_LOG_VALUE_INVALID`.
- **The web**: an area's page lists its logs under **Logs**; one log opens at a time, as a table or as cards, narrowed to a status (the wishlist among them) and grouped by a choice field (a bucket list by region), or as the **year × month matrix**: the items done or in progress, by the month they began, counted or summed by a number or money field, with each year's and each month's totals and the average a year. Wishes, plans and items given up are not in it. Like the scores (slice 5), the matrix is worked out in the browser from the items the page reads (`lifeLogMatrix.ts`), so nothing is stored for it.
- **Not yet**: a span of days, places and people as field types, item photos and files through the attachments (linked by item), tags on items, calendar, timeline and map views, saved views, reordering logs and fields, and recurring items. Links from items to entries came with slice 8.

### Links and check-ins (shipped in slice 7)

Migration `1792800000000-life-erp-links-check-ins`.

- **Notes on values** (`life_entry_links`: `entry_id`, `metric_id`, `period_start`; both sides cascade; `uq_life_entry_links_metric_period_entry`): a journal entry written about one period of a metric. The plan's `log_item_id` was left out until log items link to entries (a later slice adds the column with its own check). The entry keeps its diary's privacy, lock and sharing; the link only says which value it is about:
  - `POST /api/life/metrics/:id/entry-links` links one of the writer's entries out of the recycle bin (`404 ENTRY_NOT_FOUND` otherwise) to a period named as values are; linking again changes nothing; an archived metric keeps its notes as they are (`409 LIFE_METRIC_ARCHIVED`); a value holds 20 entries and an entry is about 20 values at most (`400 LIFE_ENTRY_LINK_LIMIT_REACHED`, counted under the writer's advisory lock). `DELETE /api/life/entry-links/:id` takes the link away and keeps the entry;
  - `GET /api/life/entry-links` lists every link with what the journal and the area need (the entry's day and title, the metric, period and area). An entry in the recycle bin is left out until restored, and a sealed time capsule's title is never sent;
  - **writing a note** is the web's: it saves a private entry for the writer's day through `POST /api/entries` (in the area's diary when it has one, else the default diary, as quick capture does), then links it. Two requests rather than an entries route of Life ERP's own, so every rule of entry creation stays in one place;
  - **the link back**: the web reads the links once while Life tracking is on (`LifeEntryLinksProvider`), and an entry in the journal shows each value it is a note on, opening its area.
- **An area's diary and tags** (`life_areas.diary_id`, `ON DELETE SET NULL`, one of the writer's own diaries, `404 DIARY_NOT_FOUND` otherwise; `life_areas.tags`, `TEXT[]`, up to 10, trimmed, each once, as entries write them): `GET /api/life/areas/:id/entries?limit=` (up to 50, the latest first, and whether more match) lists the writer's own entries homed or shown in that diary **or** carrying one of the tags. Like the journal's filters it leaves out the recycle bin, sealed time capsules and, unless the request is unlocked, locked entries. The journal's list filter was not reused: it can only narrow (diary **and** every tag), and an area's entries are the union.
- **The check-in** (`/life/check-in`):
  - `life_metrics.check_in` (true by default) says whether the check-in asks for a metric; `GET /api/life/check-in?today=` sends the tracked areas, their tracked metrics that it asks for, and their values and notes from 1 January of the year before `today`;
  - **what is due** is worked out in the browser (`lifeCheckIn.ts`) with the grids' own rules: each metric's current period of its frequency, when `periodInRange` of the metric's dates and its area's; and the period before it when that one is **missing** as the scores count it (tracked, no row, after the metric's start or its first value). Not applicable and periods outside the dates are never asked for. A missing field filled during the check-in stays in place until the page is left;
  - values save through the grids' route (`PUT …/values/:period`), and a note can be written on each.
- **The check-in reminder** (`life_check_in_reminders`, the opt-in emails' shape plus `push`; `GET`/`PUT /api/life/check-in/reminder`): every local day at the chosen hour (19:00 until another is picked) the worker looks at the writer's day, and sends only when Life tracking is on (the flag and the writer's switch) and a period of a metric the check-in asks for **ends that day** without its value: every day for a daily metric, on the last day of the writer's week for a weekly one (Sunday for Monday weeks), on the last day of a month, quarter or year. Not on every day a period is still open, so a writer with monthly ratings hears from it once a month. It goes by email (`enabled`, with its own unsubscribe kind `life-check-in`) and as a notification to the writer's devices with reminders on (`push`, web push through the writing reminder's devices), each on its own, and says only how many values wait, left out in quiet mode. The server's rule (`life-check-in-due.ts`) is the web's `periodInRange` in SQL's terms; both are small and tested apart.
- **Time zone and week start** (since [ADR 0030](./0030-writers-time-zone-and-week-start.md)): the check-in reads the writer's day and weeks, and its reminder arrives at its hour in the writer's zone; its own zone field went away (its row keeps the zone, kept in step with the profile's).
- **Counters** (tag and people counters as metrics) were planned in this slice and moved to the next one, to ship the check-in first ([slice 8](#counters-item-links-and-reflections-shipped-in-slice-8)).
- **The data download** carries each area's `diaryId` and `tags`, each metric's `checkIn` and `notes` (`periodStart`, `entryId`), and the reminder in `lifeCheckInReminder`; account erase takes the links with the metrics (and the entries) and the reminder with the account.

### Counters, item links and reflections (shipped in slice 8)

Migration `1792886400000-life-erp-counters-item-links`.

- **Counters** (`type = 'counter'`, which the table's check already took): a metric that counts the writer's entries per period instead of values typed in a cell.
  - **What it counts** is kept on the metric: `counter_tags` (`TEXT[]`, up to 10, as entries write them), `counter_person_ids` (`INTEGER[]`, up to 20 of the writer's `people`, `404 PERSON_NOT_FOUND` otherwise) and `counter_groups` (`TEXT[]`, up to 5 of the people's groups, matched ignoring case). An entry counts once when it carries one of the tags **or** mentions one of the people (`entry_people`) or someone in one of the groups. A counter needs at least one source (`400 LIFE_COUNTER_SOURCE_REQUIRED`); another type takes none (`400 LIFE_METRIC_SCALE_INVALID`) and lets its sources go when it changes type. A counter changed without new sources keeps its own, even none left (a person deleted).
  - **People as an id array, not the planned join table:** the definition is read with the metric everywhere a metric is answered (the area, the check-in, the download), with no second query. The cost is integrity by hand: `PeopleService.merge` rewrites the duplicate's id to the person kept (each once) and `delete` takes the id out, both under the people lock; a stale id would count nothing, since counting joins `people`.
  - **Counted from the entries, not stored.** A counter's value for a period is worked out when the area's values are read (`LifeCountersService`, one `GROUP BY date_trunc(frequency, date)` over the writer's entries): **every period in which the writer wrote any entry is counted**, zero when none matches; those come back in `GET …/values` with `counted: true` and are read-only (`409 LIFE_COUNTER_COUNTED` on a typed value). A period without any entry, such as a year before the journal, takes a count typed by hand, an ordinary row of `life_metric_values` (whole, from zero); once the period gains entries, the counted value wins and the typed row stays aside. Counting zero only where the writer wrote anything keeps averages honest without guessing about years without a journal. The alternatives were stored counts (to recompute on every entry change, tag rename, merge and restore) or counting only matching periods (every month without a friend event would be missing, not zero).
  - **Which entries:** the writer's own, out of the recycle bin, no sealed time capsule, and locked entries only while the request is unlocked, as Stats counts them. Weeks start on the writer's week start (`weekStartSql`, ADR 0030), as the grids' do; other periods are `date_trunc`'s.
  - The grids show counted cells greyed with their heat and read out as counted; scores and charts take them as any value (the browser reads the same list). The check-in never asks for a counter (`check_in` is always false for one), so its reminder never waits for one.
- **Entries about log items**: `life_entry_links.log_item_id` (cascade) beside `metric_id` and `period_start`, now nullable, with `chk_life_entry_links_target` (exactly a value or an item) and `uq_life_entry_links_item_entry`. `POST /api/life/log-items/:id/entry-links` links one of the writer's entries to one of their items (`404 LIFE_LOG_ITEM_NOT_FOUND`, `409 LIFE_LOG_ARCHIVED`), with the notes' limits (20 per item; an entry is about 20 values and items at most). `GET /api/life/entry-links` answers both kinds: a link names its metric and period, or its item (`logItemId`, `logItemTitle`, `logId`, `logName`), and the journal links an entry back to either. The web writes the entry first (`POST /api/entries`, private, today, in the area's diary), as for notes.
- **Notes from a grid cell**: no route of their own. Each grid offers, under it, the notes of the cell last used and **Write a note** (the next stop of `Tab` after the grid, so a note is written from the keyboard), and a cell with notes carries a corner mark and **Has notes** in its description. The cells are text fields whose keys already move, edit and save, so a second action in the cell itself would fight them; the area's **Notes** section stays for any recent period.
- **The check-in's reflection** (`life_check_in_reflections`: `user_id`, `entry_id` unique, `day`; both sides cascade; 20 a day, `400 LIFE_REFLECTION_LIMIT_REACHED`): the entry written at the end of a check-in from the built-in **Life check-in** template (its text in the reader's language, its tags and format), private, in the default diary, kept with the writer's day of the check-in. `POST /api/life/check-in/reflections` (`day`, `entryId`; keeping an entry again moves it to that day) and `DELETE …/reflections/:id` (the entry stays); `GET /api/life/check-in` answers `today`'s reflections. A table rather than a link with no metric: a reflection is about the whole check-in, and `life_entry_links` rows reach their writer through a metric or an item. "Stored with the period" became stored with the check-in's day, since one check-in spans periods of every frequency.
- **Back-filling and copying** are the web's: the check-in already reads values from 1 January of the year before, so it offers each metric's earlier periods still **missing** (the scores' rule) back to then, 12 per metric at most, the latest first, in a closed **earlier periods still empty** list; and **Copy last period's values** fills each empty field of a period with its previous period's value (not applicable included), saved through the usual route, to change if needed.
- **The data download** carries each counter's `counterTags`, `counterPersonIds` and `counterGroups` and only its typed counts in `values` (the counted ones are the entries'), each log item's `notes` (`entryId`), and `lifeCheckInReflections` (`day`, `entryId`); account erase takes the reflections with the user and the links with either side.
- **Not done here:** counters in the setup templates (a template cannot know the writer's tags; the seed has one), notes on a period not tied to one metric, the entries written *during* an item's days, and linking an existing entry from the web (the route takes any of the writer's entries).

### Roll-ups and log metrics (shipped in slice 10)

Migration `1793145600000-life-erp-rollups-log-feeds`. Where each is worked out was the slice's question: a roll-up reads only its own metric's values, which the area's page already holds, so it is worked out **in the browser**, as formulas and scores are; a log metric reads items of a log that may belong to another area, which the page does not read, so it is worked out **by the API** when the values are read, as counters are.

- **Roll-ups** (`life_metrics.rollup`: `average`, `sum`, `min`, `max`, `last` or `count`, or none): a daily or weekly metric holding numbers (not a choice or a text; `chk_life_metrics_rollup_frequency`, `400 LIFE_METRIC_SCALE_INVALID` for another given one) rolls its values up into each month and year. A week counts in the month and year of its fourth day, as the grids count it; no data and not applicable are left out; a month without a value has none, but a count is zero. Nothing is stored: the area's page (`lifeRollups.ts`) shows each roll-up as a read-only metric of its own, tracked monthly and yearly (a year × month grid, and a row among the yearly metrics), coloured (a rating's average keeps its scale; a sum or a count is a number) and scored and charted like any metric. A metric that stops being daily or weekly lets its roll-up go.
  - **Formulas read them bare** (ADR 0031): a metric tracked more often than a formula, read outside an aggregate, is read as its roll-up over the formula's period, so `[Steps] / 1000` is a monthly formula when Steps rolls up. A roll-up a formula reads that way stays while it does (`409 LIFE_METRIC_USED_IN_FORMULA` when removed, as for a type or a frequency).
  - The alternative was storing monthly and yearly rows recomputed on every daily write; the page already holds every daily value it would read.
- **Log metrics** (`type = 'log'`, added to `chk_life_metrics_type`; `life_metrics.log_id` and `log_field_id`, `chk_life_metrics_log`): a metric fed by one of the writer's logs, in its own area or another, the yearly Travels expense of Finances from the Trips log of Travels. In each period it **counts** the log's items that began then (`log_field_id` null) or **adds up** a number or money field of them; items done or under way count, by the day each began, as the log's matrix places them (wishes, plans, items given up and items without a day do not).
  - **Worked out when read, like counters** (`LifeLogFeedsService`, one `GROUP BY` over the items): a period holding such an item (with an amount, for a sum) is **fed** and comes back in `GET …/values` with `counted: true`, read-only (`409 LIFE_LOG_FED`); any other period takes a value typed by hand, an ordinary row of `life_metric_values` (a year before the log), set aside once the log feeds the period. No zero is invented for a period without items: a year without trips is no data unless typed.
  - **What it reads stays**: a log, or a field, that feeds a metric is not deleted, nor the field turned into a type that cannot be summed (`409 LIFE_LOG_FEEDS_METRIC`, naming the metrics); an area whose logs feed another area's metric is not deleted either. The foreign keys (no `CASCADE`) check at the end of each statement, so erasing an account, which removes both sides in one statement, takes them together. The metric is checked like a counter: one of the writer's logs (`404 LIFE_LOG_NOT_FOUND`), a number or money field of that log or none (`400 LIFE_LOG_FEED_INVALID`), another type reading none; it has an optional unit and no range; the check-in never asks for it.
  - `GET /api/life/inputs` lists every metric and log of the writer's, which the metric form offers (another area's log named after its area, `Travels › Trips`) and formulas read (ADR 0031 › Across areas).
- **Templates version 6**: a catalogue metric may name a log (`log`: the keys of its area, the log and the field summed). The full example's yearly Travels and Goods in Finances read the Trips log of Travels and the Purchases log of Goods. Applying creates log metrics last, once every chosen area has its logs, reading the writer's log of those names wherever it came from; without it (its area not chosen, or renamed), the metric is a number of the same unit, typed in. The undo takes a log metric back before the log it reads, and keeps a log another metric still reads.
- **Seed, download and erase**: the seed's Finances Travels and Goods are fed by the seeded Trips and Purchases, with values typed only for the years before them; the data download carries each metric's `rollup`, and a log metric's `logId` and `logFieldId` (a log and a field of the same download) with only its typed `values`; account erase takes them with the areas.
- **Not done here:** the yearly expenses of Clothes, Vehicles and Gifts, which wait for their logs (Finances), rolling up into quarters, and roll-ups of the counters' and log metrics' values from the API for features without the area's page (slice 13).

### Bringing history in (shipped in slice 11)

No migration. The question of the slice was where a spreadsheet is read and how a block of values reaches the API: one value at a time would cost a request per cell (thousands for years of history), and a server-side import would mean receiving and unpacking the writer's file.

- **One route for many periods**: `PUT /api/life/values` takes up to 200 cells, each a metric of any of the writer's areas, a period as the single route names it, and a value, a text, not applicable or none of them (no data). Each cell is checked as `PUT …/values/:period` checks one (`life-value-cells.ts` shares it: archived, formula, counted, fed, out of range, more than one given, a period named twice); a refused cell is listed with its code (`refused`) and does not stop the others. The accepted ones are written in one transaction, after reading and locking what they held, and answered with it (`saved`: `before` and `after`, null for no data), so the web takes a change back by sending the `before` states: nothing about a paste or an import is stored. Counted against `importWrite`, like the app imports.
  - The alternatives were a transaction for the whole batch, refusing everything for one bad cell (a 5-year import failing on one typo), and storing each import to undo it later (a table and a lifetime for a few minutes of use).
- **Copy, paste and fill in the grids** (`useLifeGridEditing`, `lifeGridRange.ts`): Shift with the arrows or a click draws a block from the cell it starts on, read out as it grows; copying writes it as tab-separated rows (fields with tabs, quotes or line breaks quoted, as spreadsheets do), pasting reads a spreadsheet's block from the block's top left (one value fills the whole block), and fill down or right copies the first row or column into the rest, or the row above into a single one. Each target reads its text for its own metric, exactly as typed (`parseLifeCell`); a cell shown but not typed in (a formula, a counted or fed period, a roll-up, an earlier definition's value, a period outside the dates) is skipped and counted, values beyond the grid are left out, and an empty cell over a value clears it, as a spreadsheet would. The last paste or fill can be undone (`Ctrl+Z` in a cell with nothing typed, or the button), until the page is left.
- **The spreadsheet import** (`/life/import`) reads the file **in the browser**, as the app imports do ([ADR 0020](./0020-browser-side-app-imports-and-streamed-archives.md)): a CSV through the same RFC 4180 rules as the server's reader (the delimiter guessed, a semicolon where the comma is the decimal mark), an Excel workbook through the browser's ZIP reader and an inert XML parser (cached values only, formulas never evaluated, within the limits in [Security](../security.md)). Only the values chosen are sent. Three layouts are read as they are: year × month grids (the Aeons way: a row per year, January to December, one grid per metric under its title), a row per date with a metric per column, and a value per row (date, metric name, value). Each grid, column or name goes into one metric, matched by name (alone or after its area's) until the writer chooses; dates are read as people write them in English, French and Spanish and as Excel's day numbers, then placed in the metric's period (`periodOfWhen`: a week is the writer's week holding the day; a date coarser than the metric's period is refused). The plan applies the grid's checks and the metric's dates before anything is sent, keeps the last of a period given twice, never reads an empty cell (an import never clears), leaves counted and fed periods as they are, and keeps values already recorded unless **Replace values already recorded** is ticked. At most 10,000 values an import (50 requests, and as many to undo it, within `importWrite`).
- **Privacy, quiet mode and the download**: values pasted or imported are ordinary values, in the data download and erased with the account as before, and the import's preview follows the privacy blur. Quiet mode keeps the counts of a paste or an import: they say what the action did, as result counts do, not how much the writer recorded.
- **Not done here**: CSV templates to fill (finances, subscriptions, health logs, moods), importing log items from a spreadsheet, quarterly and yearly grids read as grids (a row per date reads them), and an undo that lasts once the page is left.

### Goals, targets and habits (shipped in slice 12)

Migration `1793232000000-life-erp-goals-habits`. The slice's questions were where a goal's progress is worked out and what a habit and a week's program are made of.

- **A target per metric** (`life_metrics.target`, `NUMERIC(20,6)`): the value each period aims for, read the way the metric's direction says: at least it when higher is better, at most it when lower is. Only a metric holding numbers, other than yes or no (whose aim is yes), with a better way takes one (`chk_life_metrics_target`, `400 LIFE_METRIC_TARGET_INVALID`), and it is a value the metric takes (a rating's whole score within its scale; a formula's any number), so a range narrowed under it, or a scale preset narrowed under one of its ratings' targets, is refused (`400 LIFE_METRIC_TARGET_INVALID`, `409 LIFE_METRIC_VALUES_OUT_OF_RANGE`). A metric that changes type or direction so it no longer takes one lets it go, as a roll-up goes (`life-metric-plan.ts`). The metric's scores say how many of its periods with a value met it; a separate direction on the target was not added, since a target that pulls against the metric's own better way would colour the grids one way and the goal the other.
- **Goals** (`life_goals`, 50 per writer under the writer's lock, `400 LIFE_GOAL_LIMIT_REACHED`; `GET`/`POST /api/life/goals`, `PATCH`/`DELETE /api/life/goals/:id`): one metric or one log of the writer's (`chk_life_goals_subject`), a **measure**, a **comparison** (`at_least`, `at_most`), a **target** and a **span**:
  - a metric's goal takes a metric holding numbers (formulas, counters and log metrics included; not a choice or a text) and measures the **average** or the **total** of its values, or the **count** of its periods meeting its target, or with yes for a yes or no (`400 LIFE_GOAL_INVALID` without a target). The span must hold whole periods of the metric: a monthly metric in a quarter or a year, not a week (`400 LIFE_GOAL_INVALID`);
  - a log's goal **counts** its items done, or averages or adds up a number, amount or rating field of theirs (`chk_life_goals_log_field`). An item counts on its last day, or its day when it has none: a book started in December and finished in January is January's. This differs from the log metrics and the matrix, which place an item by the day it began, because a goal of 20 books counts books read, not books started; items under way, wished for, planned or given up do not count;
  - the span is the writer's **current week, month, quarter or year**, each in turn (in their calendar and week start, ADR 0030), or two days of the writer's (`dates`, both needed and in order, `400 LIFE_DATES_INVALID`). A period counts in a span by its first day, and a week by its fourth day, as the roll-ups count it;
  - a goal goes with its metric, log or field (`ON DELETE CASCADE`): a goal measures them, nothing else reads it.
- **Progress is worked out in the browser** (`lifeGoals.ts`), from the values and items the pages already read (`GET …/values` of the areas involved, their formulas worked out by `withCalculatedValues`, and `GET …/items` of the logs), as the scores are. This section's earlier expectation was that goals would move the rules to the server; slice 13 is where the dashboard needs scores without an area's page, so formulas and scores move to the server there and goals follow them then. Working them out here keeps formulas and roll-ups measurable today (a goal on a formula reads the same values as its grid), with no second copy of `periodInRange` or the formula evaluator in SQL. The cost is a request per area involved, bounded by the 50 goals.
- **Pace and the off-track note.** A total or a count is compared with the target spread over the span gone by: for a metric, the share of its periods in the span that are over (a period still open is not asked for yet); for a log, the share of the span's days before today. Behind by more than a tenth of that pace is **behind**, and the note says, without blame, how much by now would keep it on track; an average below its target says there is time to come back to it; a limit passed says when a fresh start comes. A goal between two days that ended says where it ended. No notification is sent: the note shows where the writer looks.
- **Habits are yes or no metrics** (`life_metrics.habit`, a daily or weekly yes or no only, `chk_life_metrics_habit`, `400 LIFE_METRIC_HABIT_INVALID`), not a table of their own: a check-off is the period's value (yes, or the check taken back as no data) through the values' route, so habits are in the grids, the scores, the check-in, the data download and the import without anything new. The streak (`lifeHabits.ts`) counts the periods in a row checked off up to the current one, or up to the one before while the current one is open; not applicable is passed over, a period outside the metric's dates ends it, and it shows from two in a row, as the writing streak does. A streak that ended is never counted or mentioned.
- **The typical week program is planned days on the metrics** (`life_metrics.planned_days`, ISO weekdays, `chk_life_metrics_planned_days`, `400 LIFE_METRIC_PLAN_INVALID`), not a planner table: a daily yes or no planned on its days, or a number of days counted weekly or less often (the example's monthly lifting days), planned as many days as its days of the week in each period, within its dates (`lifeWeekPlan.ts`). What happened is the metric's own values, so the comparison needs no new record: this week's days of each daily yes or no (done, not done, planned, done unplanned), and the last six periods of each count of days, planned beside done. A program that says what kind of session each day holds (upper body, a long run) waits for the workout log.
- **Templates version 7**: the full example's and Workout basics' lifting days are planned on Monday, Wednesday and Friday, cardio days on Tuesday and Thursday, and the full example's days off on Saturday and Sunday (`plan` in the catalogue, `plannedDays` in the templates' answer).
- **The web**: `/life/goals` (**Goals and habits**, linked from `/life`) with the goals, **Habits** and **Week program**; **Goals and habits** in a metric's form (`LifeMetricPlanFields`); the target and the share of periods meeting it in the scores; and **Life goals** beside the writing goal in Stats while Life tracking is on. Quiet mode leaves out the progress numbers and bars, the streaks and the counts of days done, and keeps the goals, where they stand in words, and the check-offs; the numbers follow the privacy blur.
- **Seed, download and erase**: the seed gives Happiness a target of 4, adds a daily Stretched habit checked off on most of the last weeks up to yesterday, and four goals (Happiness's average this year, 12 books, 150 lifting days, 20 days stretched this month); the data download carries each metric's `target`, `habit` and `plannedDays` and the goals in `lifeErpGoals`; account erase takes the goals by `user_id`.
- **Not done here:** goals evaluated without the browser (with slice 13's server-side scores), a dashboard widget for goals and streaks (slice 13), reminders or notifications about goals, savings goals and goals to reduce a substance as named presets (they are goals on the metrics today), a planner of session kinds per day (with the workout log), and a target that changes over time.

### Formulas and templates

- **Formulas shipped in slice 9**, as designed here, in [ADR 0031](./0031-life-tracking-formulas.md):
  - a **formula metric** is a `life_metrics` row of type `formula` whose expression is stored as text with references by id (`life_metrics.formula`, `{12}`), never by name. Renames cannot break it, and the editor shows names;
  - a formula has no stored values of its own: they are worked out from its inputs for each period, in the browser as the scores are, and cached only if measuring shows a need;
  - the parser is a small whitelisted grammar: numbers, references, `+ - × ÷`, parentheses and named functions (sum, average, min, max, count, last, ratio, change, previous, running total, round, abs). It is never `eval`;
  - a dependency table (`life_metric_inputs`) refuses cycles on save and keeps a metric a formula reads from being deleted or changing its type or frequency.
- **Setup templates** are versioned JSON documents in the code: areas, sub-areas, metrics with scales and labels, and logs with fields, without values. Slice 2 shipped them as described under [Setup templates](#setup-templates-shipped-in-slice-2).
  - Applying one creates ordinary rows and merges by name: it adds what is missing and never overwrites what the writer has.
  - A shared template file is the same document, exported from a writer's setup with no data.
  - Version 4 (slice 6) adds **logs** to the catalogue's areas, each with its fields (a rating's shared scale, a choice's options, an amount's currency in each language), and three areas made of logs: Travels (Trips), Activities (Festivals, Books) and Goods (Purchases); Socials gains a Past relationships log. A template's area takes every log when it names no metric, otherwise the logs it lists. Applying adds the logs missing by name with their fields (a log the writer has is kept as it is, `keptLogs`); the undo takes back those still without items (`logIds`, `removedLogs`, `keptLogs`), and an area only once it holds no log either. The seed fills them with items (`scripts/lib/seed-life-logs.ts`), checked against their fields by `db:validate-seed`.
  - The Example Setup is the first template, and the development seed (slice 2) applies it with several years of values.

### Setup templates (shipped in slice 2)

- **Built-in, versioned data in the code**: one JSON document, `thoughty-server/src/modules/life/templates/life-templates.json`, with a `version` raised whenever a template changes. It holds:
  - shared rating **scales** (1 to 5 with one word per value, such as quality, severity, how often, hope);
  - **units** written per language (money is `$` in English and `€` in French and Spanish until the currency setting lands; the writer changes a unit like any cosmetic field);
  - a **catalogue of areas**, each with its sub-areas and metrics, every text in English, French and Spanish;
  - the **templates**, each a choice of those areas and metrics by key: Life, Work, Health, Socials, Workout and Finances basics, and the full example (every area and metric).
- **Why not rows in the database**: a template is the product's content, not the writer's. Rows would need a migration for every wording change, and a writer's areas would then point to shared rows that could change under them. Applied templates become ordinary rows with no link back, so a new version never touches anything applied before; applying it again adds only what is new, by name.
- **Why JSON rather than TypeScript**: it is the shape a shared template file will have (export and import, a later slice), and the web's end-to-end mock reads the same document, so the tests show exactly the templates the API serves. `life-template-catalog.ts` types and localizes it, and a spec checks every text, limit, key, scale and reference, and that each metric's definition is one the API takes as it is.
- **The API**: `GET /api/life/templates?language=` returns the catalogue in one language. `POST /api/life/templates/apply` takes the areas by key, each with its metric keys and up to 20 metrics of the writer's own (a name, a 1 to 5 rating or a number, monthly or yearly), in the language they are written in; an unknown key is `400 LIFE_TEMPLATE_UNKNOWN`.
- **Merging by name**, in one transaction under the same advisory locks as single creates:
  - an area, sub-area or metric the writer already has with the same name, whatever its case and archived ones included, is kept exactly as it is (its icon, description, type, scale, unit and values), and only what is missing is created; an archived area stays archived and receives the missing metrics;
  - sub-areas are created only when a created metric goes in them;
  - the limits hold for the whole template: past one, nothing is created (`400 LIFE_*_LIMIT_REACHED`).
- **Undo**: applying answers the ids it created (and how many areas and metrics it kept). `POST /api/life/templates/undo` takes those ids back, among the writer's own only: first the metrics without values, then the sub-areas and areas left with no metric. A metric with values recorded since, or an area the writer added a metric to, stays. Nothing is stored about an application, so no migration is needed; after the notice is closed, the writer removes areas one by one as usual.
- **Onboarding**: `/life` with no area at all is the setup (a template, or areas picked one by one, then their metrics, untick some or add one's own). `/life/setup` offers the same later, with a note on each area the writer already has. It is also the place the first-run onboarding's "Track my life" choice can open once that choice exists.
- **Development seed**: `npm run seed` applies the full example in English for `test`, with Life tracking on and values from January 2019 to last month (yearly metrics from 2016), deterministic, a few cells without data and the Work ratings not applicable for five months between two jobs (`scripts/lib/seed-life.ts`). `db:validate-seed` checks every value against its metric.
- **What the Example Setup needs later**: slice 2's full example approximated the Example Setup with ratings and numbers. Quality levels and hope scores stay 1 to 5 ratings with those words; counts, money and body measures are numbers. Version 2 (slice 3) uses the new types where the Example Setup asked: how often for alcohol, cigarettes and time with friends, trends for eyesight, skin and hair, a duration for time ill, yes or no for being in a relationship, a choice for the training program, and texts for a typical week and other health notes. Markers, state spans, formulas (savings rate, lean mass, net worth), logs (trips, festivals, books, purchases, past relationships) and the salary simulator come with their slices; TODO.md › Example Setup says which.

### Links to the rest of Thoughty

What already exists is linked, not copied:

- **Entries** stay the place for words. A note on a value or a period, a reflection after a check-in, or the story of a trip is an entry linked through `life_entry_links (entry_id, metric_id | log_item_id, period_start)`. The entry keeps its diary's privacy, lock and sharing, and the link is removed with either side.
- **Tags**: an area can name tags whose entries show beside its metrics. Log items use the journal's tags, one tag concept. Tag counters are `counter` metrics computed from entries.
- **People**: a `people` log field and person counters refer to `people` rows (a counter by id in `counter_person_ids`, slice 8). Merging people moves the links and the counters' ids.
- **Life eras**: an era can carry an area and a state for state spans, and metrics and areas take start and end dates from an era. In both cases the era is referenced, not duplicated.
- **Diaries**: an area can be linked to one diary, whose entries it shows. Life data itself belongs to the writer, not to a diary, so it is never shared with a diary's co-writers. Shared areas, if they come, get their own membership as in ADR 0026.

### Privacy, the data download and account erase

- Life data is always private:
  - it never reaches the public feed, share text, a shared diary or another writer;
  - every route resolves the area or metric through `life_areas.user_id = caller`, and another writer's id is `404`.
- **Privacy blur** covers what the writer recorded or wrote about it: values, area descriptions and help text, and log items' titles and values and the year × month matrix. Names of areas and metrics and a scale's labels are definitions, not records, and stay readable, like diary names, so the page can still be found.
- **Quiet mode** hides the numbers that measure the writer's activity: how many values a metric holds, and how many items a log holds (the matrix stays: counting items is what the writer asked it for). It does not hide the values themselves, which are the writer's own data, as moods are.
- Later, a sensitive area will be left off dashboards and the year in review.
- The **data download** carries `lifeErp`: every area, archived ones included, with its sub-areas and metrics, each with its definition (a choice's options in `labels`) and every value (`periodStart`, the period's first day; `value`, a number or a choice's key; `text`; `notApplicable`). A period with no data has no entry. Since slice 6 each area also carries its `logs`, each with its fields (their definitions) and every item (title, status, days) with its values (`fieldId`, `value`, `text`, `date`).
- **Account erase** removes everything through `life_areas.user_id … ON DELETE CASCADE` and the cascades below it. The account purge spec checks it.
- Life data is never sent to AI in slice 1. Later AI features follow the entry consent rules.

### Turning it on

- **Feature flag `lifeErp`**: an operator switch, on unless turned off, as in ADR 0017. Production can hide the feature while slices land. Off, every `/api/life` route answers `503 FEATURE_DISABLED` and the web shows nothing of it.
- **Profile › Appearance › Life tracking**: the writer's own switch (`lifeTracking`, a user setting, off by default). Off, there is no nav entry, and `/life` and `/life/:areaId` lead back to the journal.
- The switch is a display preference: turning it off keeps every value, and the API stays usable, so a download or a later re-enable loses nothing. A writer who never turns it on sees the journal exactly as before.

## Consequences

- Later slices add types, frequencies, logs and formulas as rows, checks and columns next to the ones shipped. Nothing shipped needs rewriting:
  - the type and frequency checks already allow them;
  - `period_start` already keys every frequency;
  - the value columns are shared with log items.
- The writer cannot reshape a metric that has values: they redefine it as a successor (slice 4). The web says so where the fields are disabled.
- One `NUMERIC(20,6)` column carries every numeric value. The API returns numbers as JSON `double`s, and precision beyond six decimals is refused, not rounded.
- `labels` as JSONB on the metric suits per-metric words. Shared presets are a table whose words each following metric keeps a copy of, not a rewrite.
- Weeks keyed by start day and periods as dates keep the model free of time zones. Only "what is due now" depends on the writer's zone: the check-in reads the writer's day, and its reminder follows the writer's zone (ADR 0030).

## Slice plan

1. **Foundation (this ADR):** the Profile switch and flag; areas, sub-areas, rating and number metrics, monthly and yearly; grid entry; the download and erase.
2. The development seed with the Example Setup, and the Life tracking onboarding with setup templates.
3. More types and frequencies (shipped): daily, weekly and quarterly grids; duration, yes/no, choice, frequency, trend and text metrics, with the templates and the seed using them.
4. Scale presets, start and end dates on metrics and areas (by hand or from a life era), and metric succession (shipped). Split from slice 3 on 2026-12-03 to ship the types first.
5. Scores and charts (shipped): averages, lowest and highest, shares, runs and what is missing per metric and year, trend charts per metric and per area with their tables, and heatmap colours in the grids, worked out in the browser.
6. Logs and collections (shipped): logs with typed fields and items, statuses and the wishlist, table and card views, the year × month matrix, templates (version 4) and seeded items.
7. Links and check-ins (shipped): notes on values as linked entries, an area's diary and tags, the check-in screen and its reminder.
8. Counters, item links and reflections (shipped): tag, people and group counters as metrics (moved from slice 7), entries about log items, notes written from a grid cell and marked cells, back-filling and copying in the check-in, and its reflection from the Life check-in template.
9. Calculated metrics (shipped, [ADR 0031](./0031-life-tracking-formulas.md)): formula metrics with the editor's suggestions, preview and problems, built-in functions, a dependency table refusing loops, values worked out in the browser as inputs change, and the templates' formulas; with the first-run onboarding's "Tracking my life".
10. Roll-ups and log metrics (shipped, [Roll-ups and log metrics](#roll-ups-and-log-metrics-shipped-in-slice-10), [ADR 0031 › Across areas](./0031-life-tracking-formulas.md#across-areas-shipped-in-slice-10)): daily and weekly metrics rolled up into months and years in the browser, metrics fed by a log of any area worked out by the API, formulas reading other areas' metrics, and templates version 6.
11. Bringing history in (shipped, [Bringing history in](#bringing-history-in-shipped-in-slice-11)): copy, paste and fill in the grids with their undo, and the spreadsheet import (CSV and Excel) read in the browser, through `PUT /api/life/values`.
12. Goals, targets and habits (shipped, [Goals, targets and habits](#goals-targets-and-habits-shipped-in-slice-12)): a target per metric, goals on metrics and logs worked out in the browser with a gentle word on the pace, habits as yes or no metrics with their streaks, and the typical week as planned days on the metrics.
Slices 13 onwards are planned in TODO.md › Aeons - Life ERP › Foundation.

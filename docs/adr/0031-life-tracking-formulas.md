# ADR 0031: Life Tracking Formulas

- Status: Accepted
- Date: 2026-12-06

## Context

Life tracking's third layer (ADR 0029) is calculations: metrics worked out from others, such as a savings rate (savings ÷ income), lean mass (weight × (1 − body fat ÷ 100)) or a yearly net worth (each account's latest balance of the year, plus the yearly amounts, less the debts). ADR 0029 › Formulas and templates fixed the outline at design level: a `formula` metric, references by id, a small whitelisted grammar never run through `eval`, a dependency table refusing cycles, and no stored values unless measuring shows a need. Slice 9 builds it, with an editor that suggests names, previews the result and says what is wrong, and recalculation when a value changes.

Three questions needed an answer: where values are worked out, how a formula is parsed safely, and what a formula means when its inputs are tracked at another frequency or have gaps.

## Decision

### Kept as text with ids, shown with names

- `life_metrics.formula` (`VARCHAR(1000)`, migration `1793059200000-life-erp-formulas`) holds a `formula` metric's formula with each metric it reads as its id in braces: `ratio({14}, {12}) * 100`. `chk_life_metrics_formula` keeps a formula on formula metrics only, and on every one of them.
- The editor shows and reads names in brackets, `ratio([Savings], [Income]) * 100`, a `]` in a name doubled. The web turns names into ids before it sends a formula and back when it shows one, so a rename never breaks a formula and the API never resolves names (the API stays one way to say one thing).
- **`life_metric_inputs`** (`metric_id`, `input_metric_id`, both cascading, primary key on the pair, `chk_life_metric_inputs_other`): which metrics each formula reads, rewritten on every save. It lets the API refuse a loop and answer "a formula reads this metric" without parsing every formula of the area.

### The grammar, read by a hand-written parser

```
formula   := sum
sum       := product (('+' | '-') product)*
product   := unary (('*' | '/' | '×' | '÷') unary)*
unary     := ('-' | '+') unary | primary
primary   := number | reference | '"' state '"' | function '(' arguments? ')' | '(' sum ')'
arguments := sum ((',' | ';') sum)*
```

- Numbers take a point for decimals (`0.5`), so a comma always separates arguments; `;` does too, as French and Spanish spreadsheets write it.
- Functions, in English in every language like the names of a programming language (the editor describes each one in the reader's language): `sum`, `average`, `min`, `max`, `count` and `last` (aggregates), `ratio`, `change` (less the period before), `previous`, `running` (a running total), `round` (0 to 6 decimals) and `abs`; since slice 14, `share`, the share of a period in a state ([Share of a period in a state](#share-of-a-period-in-a-state-slice-14)).
- **Safety**: a recursive-descent parser over a tokenizer that knows only numbers, references, function names and these symbols; anything else is refused where it stands. Nothing is ever evaluated as code (`eval`, `Function`), function names are looked up in a fixed table with `Object.hasOwn` (no prototype lookup), nesting is capped at 50 levels so the parser never runs out of stack, and a formula is at most 1,000 characters. The same grammar is implemented twice, once per app (`life-formula.ts`, `lifeFormula.ts`), each small and tested apart, as `periodInRange` already is.

### What a formula may read

- The **other metrics of its own area** that hold numbers: ratings, numbers, durations, yes or no, how often, trends, counters, log metrics and other formulas. A choice and a text have no number to calculate with. Since slice 10, **another area's metrics** too (see [Across areas](#across-areas-shipped-in-slice-10)): references were ids from the start, so nothing stored changed.
- **Frequencies**: a metric tracked as often is read in the same period; one tracked less often (a yearly amount in a monthly formula) in the period holding it; one tracked more often only straight inside an aggregate, which reads all its values of the formula's period. A week counts in the month, quarter and year of its fourth day, as the grids count it. A bare reference to a metric tracked more often is refused, unless the metric rolls up (slice 10, ADR 0029 › Roll-ups and log metrics): whether twelve monthly balances should be added up or the last one taken is the writer's to say, once in the formula or once on the metric, as its roll-up, which the formula then reads over its period and which stays while the formula reads it that way.
- **Loops** are refused on save (`400 LIFE_FORMULA_LOOP`), the check run under the writer's formulas lock (since slice 10; the area's metrics lock before) so two saves, in any areas, cannot close one together.
- **A metric a formula reads** cannot be deleted, nor change its type or frequency, until the formula stops reading it (`409 LIFE_METRIC_USED_IN_FORMULA`, naming the formulas). Archiving it is allowed: its values stay and the formula keeps reading them. A metric redefined (ADR 0029 › Versioning) keeps feeding the formulas reading it with the values recorded under it; editing the formula's text picks the successor by name.
- Anything else wrong is `400 LIFE_FORMULA_INVALID` with what and where; the editor says it in the writer's language before anything is sent.

### Worked out in the browser, not stored

- Like the scores (ADR 0029 › Scores and charts), a formula's values are worked out in the browser from the values the area's page already reads (`lifeFormulaEval.ts`), merged among them with `calculated: true`, and drawn, scored and charted like any number. Nothing is stored, so there is nothing to invalidate: a value saved goes into the page's values and every formula reading it, directly or through another, follows at once. That is the recalculation the epic asked for, without a server round trip or a dependency walk on write.
- **The periods**: those in which some metric the formula reads has a value (each period of a less frequent one's span, up to the current period), within the formula's dates and its area's.
- **Gaps**: no data and not applicable are no value. Arithmetic with no value has none; an aggregate leaves it out and has none only when nothing is left (`count` is then 0); a division by zero has none. A formula's period without a value is never *missing*: the scores do not count it, and the check-in never asks for a formula (`check_in` is always false for one).
- **Precision**: six decimals, as stored values; a cell shows two, the scores every one.
- The alternatives were stored values (recomputed on every write of every input, with the formula's own dependants, and kept consistent through deletes, archives and week-start moves) and computing on the server at read time (a second evaluator to keep identical to the editor's preview). Both stay open: the API holds what it needs (the formula, its inputs) for the server to evaluate when a feature without the area's page needs values, such as dashboards, goals or the year in review.

### Templates, seed, download and erase

- The setup templates (version 5) write a formula with the catalogue's keys (`ratio({savings}, {income}) * 100`), shown with the localized names; choosing a formula chooses the metrics it reads (`inputs`), and applying creates it after them, reading the area's metrics by name. The full example gains lean mass and weight change (Workout), the savings rate and the year's savings (Finances) and net worth (Assets); Finances basics gains the savings rate.
- The development seed writes the example's formulas with their inputs; they hold no values.
- The data download carries each formula's `formula` (ids of metrics in the same download) and no `values`; account erase takes formulas and their inputs with the metrics.

### Across areas (shipped in slice 10)

- **Kept the same**: a formula keeps its references as ids (`{20}`); the API checks them against every metric of the writer's (`400 LIFE_FORMULA_INVALID` for any other id, so another writer's metric cannot be named) and refuses a loop through formulas of any area, reading `life_metric_inputs` across the writer's areas under one advisory lock per writer (`life_formulas`, taken last, after the area's metrics lock, so locks are always taken in the same order).
- **Named after their area**: the editor shows another area's metric as `[Area › Metric]` (`[Finances › Savings]`) and lists them after the area's own when `[` is typed. The web builds that list from `GET /api/life/inputs` (every metric and log of the writer's) by naming each other area's metric after its area (`lifeSources.ts`), so the parser, the suggestions and the display read names as before; an area renamed renames the references shown, and the ids never change.
- **Still worked out in the browser.** `GET /api/life/areas/:id/values` also answers the values of the other areas' metrics the area's formulas read, directly or through other formulas (a recursive walk of `life_metric_inputs`, counters' and log metrics' worked-out values included); the page works out its formulas and the other areas' formulas they read through, each within its own area's dates, and shows only its own. The editor's preview reads the values of each area a formula names (the same query each area's page uses). The alternative, evaluating on the server, stays the plan for features without an area's page (slice 13).
- **What stays**: an area whose metrics a formula of another area reads cannot be deleted (`409 LIFE_METRIC_USED_IN_FORMULA`, naming the formulas), as a metric cannot; what reads within the area goes with it. Archiving keeps the values a formula reads.

### Share of a period in a state (slice 14)

- **What it reads**: `share("In a relationship")` is the share, from 0 to 1, of each of the formula's periods spent in that state, from the writer's **state spans**, the life eras naming a state (ADR 0029 › Life timeline, events and state spans). States are matched ignoring case and the spaces around them; eras that overlap count each day once; an era still going on runs to the writer's day, and the current period is measured as far as it has gone, so a yearly `share(...) * 12` reads as months so far. Its periods are those a span in the state touches, up to the current one, within the formula's dates and its area's, beside those of the metrics it reads; a formula reading only `share` reads no metric (`life_metric_inputs` holds nothing for it).
- **The grammar**: a state is a string in double quotes, the only string the language has, and only `share`'s single argument may be one (`400 LIFE_FORMULA_INVALID` otherwise: a state anywhere else, `share` without one, or a state that is empty, longer than 50 characters or holds a quote, a bracket or a brace). Eras refuse those characters in their state (`chk_life_eras_state`), so a state always fits between the quotes and never looks like a reference by name (`[…]`) or by id (`{…}`); the tokenizers read a quoted string whole, so a bracket inside one is never taken for a name. Function names stay English; the state is the writer's own words.
- **Why states are named, not referenced by id**: a state is a word several eras share (Employed at two companies, In a relationship twice), not one row, so there is no id to keep. Renaming a state in every era it names changes what a formula reads, as renaming a word would; the editor suggests the states the eras name after `"`, so a formula is written with the same spelling. A state no era names gives no periods and no values, never an error, so a formula keeps working while the eras are being entered.
- **Where it is worked out**: in the browser with the other formulas (`lifeFormulaEval.ts`, `lifeStateSpans.ts`), from the eras the app already reads (`GET /api/life-eras`, one query for every page), passed to the evaluator beside the values; the server only checks the grammar (`life-formula.ts`).

### Where formulas and scores are worked out (slice 13)

The plan was for slice 13 to start evaluating formulas and scores on the server, for the dashboards. Building them showed that the dashboards are a page in the browser too, with every value it needs one request per area away, so this slice keeps the evaluation where it is and gets it ready to move:

- **Still in the browser.** The area scores, the life score, the wheel, the dashboards' widgets, the records and the goals are worked out from `GET /api/life/areas/:id/values` of the areas involved, read through one hook (`useLifeAreasValues`, shared by the goals, the scores, the dashboards and Stats' records) with the same query keys as the areas' pages, so a value saved on a page shows on every dashboard at once and each area is read once. The cost is a request per area with a scored metric (50 areas at most), answered once and kept, as the goals already paid.
- **No second evaluator yet.** Moving the evaluation now would have meant a server copy of `lifeFormulaEval.ts`, `lifeRollups.ts`, `periodInRange`, the period arithmetic and the new `lifeAreaScores.ts`, kept identical to the browser's and read by nothing: no feature runs without a browser yet. The alternatives weighed were (a) porting them to `thoughty-server` beside `life-formula.ts`, (b) a shared, framework-free package both apps build from (a workspace in the repository root, which changes both apps' builds, their Dockerfiles and CI), and (c) SQL for the scores. (c) would put the rules of what counts a third time; (a) doubles the code to test; (b) is the right end state and is what the first server reader will bring.
- **Ready to move.** The new rules are pure functions over the API's rows with nothing of React (`lifeAreaScores.ts`, `lifeRecords.ts`, the statistics in `lifeStats.ts`), beside the formula evaluator and roll-ups already written that way. Their only tie to the browser is the writer's week start, read from the profile (`writersCalendar.ts`), which a server evaluator takes from the writer's settings (ADR 0030).
- **What moves them.** The first feature that needs values without the writer's browser: the monthly recap email's and the year in review's area scores (left from slice 14 for its remaining part), goal reminders, or a dashboard shared beyond the browser. That slice builds option (b), moving these modules into the shared package unchanged, and the server then answers scores (and goals' progress) from it.

## Consequences

- A formula is cheap to change and can never drift from its inputs, but its values exist only where the area's values are read. A feature that needs them without the browser moves `lifeFormulaEval.ts`, with the roll-ups and the scores, into a package both apps share ([Where formulas and scores are worked out](#where-formulas-and-scores-are-worked-out-slice-13)).
- Function names stay English in every language; localized aliases could be added to the tokenizer later without changing what is stored.
- Two parsers must agree. Both are small, share the grammar written here and are covered by their own tests; the e2e mock validates formulas with the web's.

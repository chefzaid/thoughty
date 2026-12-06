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
primary   := number | reference | function '(' arguments? ')' | '(' sum ')'
arguments := sum ((',' | ';') sum)*
```

- Numbers take a point for decimals (`0.5`), so a comma always separates arguments; `;` does too, as French and Spanish spreadsheets write it.
- Functions, in English in every language like the names of a programming language (the editor describes each one in the reader's language): `sum`, `average`, `min`, `max`, `count` and `last` (aggregates), `ratio`, `change` (less the period before), `previous`, `running` (a running total), `round` (0 to 6 decimals) and `abs`. The planned "share of a period in a state" waits for state spans.
- **Safety**: a recursive-descent parser over a tokenizer that knows only numbers, references, function names and these symbols; anything else is refused where it stands. Nothing is ever evaluated as code (`eval`, `Function`), function names are looked up in a fixed table with `Object.hasOwn` (no prototype lookup), nesting is capped at 50 levels so the parser never runs out of stack, and a formula is at most 1,000 characters. The same grammar is implemented twice, once per app (`life-formula.ts`, `lifeFormula.ts`), each small and tested apart, as `periodInRange` already is.

### What a formula may read

- The **other metrics of its own area** that hold numbers: ratings, numbers, durations, yes or no, how often, trends, counters and other formulas. A choice and a text have no number to calculate with. Another area's metrics wait for the cross-area roll-ups slice, which can give references an area without changing what is stored.
- **Frequencies**: a metric tracked as often is read in the same period; one tracked less often (a yearly amount in a monthly formula) in the period holding it; one tracked more often only straight inside an aggregate, which reads all its values of the formula's period. A week counts in the month, quarter and year of its fourth day, as the grids count it. A bare reference to a metric tracked more often is refused: whether twelve monthly balances should be added up or the last one taken is the writer's to say.
- **Loops** are refused on save (`400 LIFE_FORMULA_LOOP`), the check run under the area's metrics lock so two saves cannot close one together.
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

## Consequences

- A formula is cheap to change and can never drift from its inputs, but its values exist only where the area's values are read. A feature that needs them elsewhere ports `lifeFormulaEval.ts` to the server, beside the parser already there.
- Function names stay English in every language; localized aliases could be added to the tokenizer later without changing what is stored.
- Two parsers must agree. Both are small, share the grammar written here and are covered by their own tests; the e2e mock validates formulas with the web's.

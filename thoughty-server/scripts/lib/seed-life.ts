/**
 * Life tracking for the development seed (ADR 0029): the full example template (`full-example`, every area and metric
 * of the catalogue, in English) applied to test (1), with values from January 2019 to last month for the monthly
 * metrics and from 2016 for the yearly ones. Values are deterministic: each metric follows its own slow trend with
 * some noise; about one cell in twenty is left without data, the Work ratings are not applicable for the five months
 * between two jobs in 2020, and the current month (and year) is left to fill in. Every type has values: yes or no
 * months in a relationship, how often, trends, days ill, the training program chosen each month, and a few texts.
 * Slice 4: the ratings follow scale presets named after the catalogue's shared scales; Happiness succeeds an older
 * Happiness out of 10 (2017 and 2018, archived with its values); and Cigarettes ends with 2021, when smoking stopped.
 * Slice 6: the example's logs hold items (trips with a bucket list, festivals, books, purchases, past relationships;
 * `seed-life-logs.ts`). Slice 9: the example's formulas (lean mass, weight change, fat mass, fat and lean mass changes,
 * savings rate and the year's savings, net worth) are kept with the metrics they read, and hold no values: the browser
 * works them out. Slice 10: the yearly Travels and Goods expenses of Finances are fed by the Trips and Purchases logs,
 * and keep values typed only for the years before those logs' first items.
 */
import { LIFE_TEXT_VALUE_MAX_LENGTH } from '../../src/modules/life/dto';
import { dayBefore } from '../../src/modules/life/life-dates';
import { lifeFormulaFromNames, lifeFormulaInputs, parseLifeFormula } from '../../src/modules/life/life-formula';
import { definitionOf, resolveDefinition, valueFits } from '../../src/modules/life/life-metric-definition';
import { storedDefinition } from '../../src/modules/life/life-metrics.service';
import {
    chooseLifeTemplateAreas,
    lifeTemplateChoices,
    localizeLifeTemplates,
    type LifeTemplateArea,
    type LifeTemplateMetric,
} from '../../src/modules/life/life-template-catalog';
import { chance, createRng, type Rng } from './seed-content';
import { buildLifeLogSeed, findInvalidLifeLogItems, insertLifeLogs, type LifeLogSeed } from './seed-life-logs';
import { query } from './db';

const TEST = 1;
const FIRST_MONTHLY_YEAR = 2019;
const FIRST_YEARLY_YEAR = 2016;
/** Months between two jobs: the Work ratings do not apply then. */
const BETWEEN_JOBS = new Set(['2020-04', '2020-05', '2020-06', '2020-07', '2020-08']);
/** Metrics tracked until a day, by `area/metric` key: smoking stopped with 2021, so the later years are not missing. */
const ENDS: Record<string, string> = { 'health/cigarettes': '2021-12-31' };
/** The example's Happiness succeeds an older one, rated out of 10 each month in these years. */
const OLD_HAPPINESS = { key: 'life/happiness', from: 2017, to: 2018, max: 10 };

export interface LifeSeedValue {
    metric: string;
    period: string;
    /** The number or the choice's option key; null with no text when the period does not apply. */
    value: number | null;
    /** A text metric's words. */
    text?: string;
}

/** An archived metric that a metric of the example succeeds, with its own definition and values. */
export interface LifeSeedPredecessor {
    /** The successor's `area/metric` key. */
    successor: string;
    metric: LifeTemplateMetric;
    /** The day the successor starts; the predecessor ends the day before. */
    successorStartsOn: string;
    values: LifeSeedValue[];
}

export interface LifeSeed {
    areas: LifeTemplateArea[];
    /** By `area/metric` key. */
    values: Map<string, LifeSeedValue[]>;
    predecessors: LifeSeedPredecessor[];
    /** The items of the example's logs, by `area/log` key. */
    logs: LifeLogSeed;
}

/** Where a period sits in the seeded span (0 at its start, 1 now), its month (1 to 12) and year. */
interface Moment {
    progress: number;
    month: number;
    year: number;
}

type NumberShape = (moment: Moment, rng: Rng) => number;

/** Rounded to `decimals` places, or to tens, hundreds… for a negative `decimals`. */
const round = (value: number, decimals = 0) => (decimals >= 0 ? Number(value.toFixed(decimals)) : Math.round(value / 10 ** -decimals) * 10 ** -decimals);
const spread = (rng: Rng, width: number) => (rng() - 0.5) * width;
const range = (rng: Rng, min: number, max: number) => min + rng() * (max - min);
const trend = (from: number, to: number, noise: number, decimals = 0): NumberShape =>
    ({ progress }, rng) => round(from + (to - from) * progress + spread(rng, noise), decimals);

/** How the example's numbers move over the years; a number not listed stays between 0 and 10. */
const NUMBERS: Record<string, NumberShape> = {
    'socials/dates': (_moment, rng) => Math.floor(range(rng, 0, 5)),
    'socials/matches': (_moment, rng) => Math.floor(range(rng, 6, 60)),
    'socials/friend-events': ({ month }, rng) => Math.floor(range(rng, 1, month === 7 || month === 12 ? 10 : 7)),
    'socials/social-events': (_moment, rng) => Math.floor(range(rng, 0, 4)),
    'workout/lifting-days': ({ month }, rng) => Math.floor(range(rng, month === 8 ? 2 : 6, 16)),
    'workout/cardio-days': (_moment, rng) => Math.floor(range(rng, 2, 10)),
    'workout/days-off': (_moment, rng) => Math.floor(range(rng, 6, 14)),
    'workout/weight': trend(84, 75, 1.6, 1),
    'workout/body-fat': trend(25, 16, 1.2, 1),
    'workout/waist': trend(98, 86, 1.5, 1),
    'finances/income': ({ progress, month }, rng) => round(3200 + 1700 * progress + (month === 12 ? 1500 : 0) + spread(rng, 200), -1),
    'finances/home': trend(950, 1150, 0),
    'finances/food': trend(380, 520, 120),
    'finances/car': (_moment, rng) => round(range(rng, 120, 320)),
    'finances/utilities': ({ month }, rng) => round(range(rng, 110, 150) + (month <= 2 || month === 12 ? 60 : 0)),
    'finances/subscriptions': trend(45, 85, 10),
    'finances/going-out': (_moment, rng) => round(range(rng, 60, 320)),
    'finances/pension': trend(150, 220, 0),
    'finances/other-expenses': (_moment, rng) => round(range(rng, 40, 260)),
    'finances/travel-spending': (_moment, rng) => round(range(rng, 600, 4200), -1),
    'finances/clothes': (_moment, rng) => round(range(rng, 250, 900), -1),
    'finances/goods': (_moment, rng) => round(range(rng, 200, 2600), -1),
    'finances/vehicles': ({ year }, rng) => (year === 2021 ? 14500 : round(range(rng, 0, 400), -1)),
    'finances/gifts': (_moment, rng) => round(range(rng, 300, 800), -1),
    'assets/bank-accounts': (_moment, rng) => round(range(rng, 1500, 6500), -1),
    'assets/savings-accounts': trend(4000, 32000, 1500, -2),
    'assets/investments': ({ progress }, rng) => round(Math.max(0, 42000 * progress ** 1.4 + spread(rng, 5000 * progress)), -2),
    'assets/life-insurance': trend(2000, 24000, 800, -2),
    'assets/employee-savings': trend(0, 15000, 600, -2),
    'assets/real-estate': ({ year }) => (year < 2022 ? 0 : 245000 + (year - 2022) * 6000),
    'assets/money-lent': ({ year }, rng) => (year % 3 === 0 ? round(range(rng, 300, 2500), -2) : 0),
    'assets/debts': ({ year }) => (year < 2022 ? 0 : 210000 - (year - 2022) * 9000),
};

/** Months in a relationship, for yes or no: from the first month to the last, both included. */
const RELATIONSHIPS = [['2019-03', '2020-06'], ['2021-09', '2023-02'], ['2024-05', '2099-12']];

/** How the example's other types move: yes (1) or no (0), how often (0 to 4), a trend (-2 to 2), days, an option key. */
const OTHERS: Record<string, (moment: Moment, rng: Rng, period: string) => number> = {
    'socials/in-relationship': (_moment, _rng, period) => Number(RELATIONSHIPS.some(([from, to]) => period >= from && period <= to)),
    'socials/friend-events': ({ month }, rng) => Math.min(4, Math.floor(range(rng, 1, month === 7 || month === 12 ? 5 : 4))),
    'health/alcohol': ({ progress }, rng) => Math.max(0, Math.min(4, Math.round(3 - 2 * progress + spread(rng, 1)))),
    'health/cigarettes': ({ year }) => (year < 2019 ? 3 : year < 2021 ? 1 : 0),
    'health/eyesight': ({ year }) => (year % 3 === 0 ? -1 : 0),
    'health/skin': (_moment, rng) => Math.round(spread(rng, 3)),
    'health/hair': ({ year }, rng) => (year >= 2022 ? -1 : Math.round(spread(rng, 2))),
    'health/time-ill': (_moment, rng) => Math.floor(range(rng, 0, 18)),
    // Full body, then push, pull, legs; cardio in the summer, and a rest month each winter
    'workout/program': ({ year, month }) => (month === 1 ? 5 : month === 7 || month === 8 ? 4 : year < 2022 ? 1 : 3),
};

/** A few years' texts; the others are left without data. */
const TEXTS: Record<string, Record<string, string>> = {
    'passions/typical-week': {
        2019: 'Mon and Thu lifting, Wed band practice, Sat long run.',
        2022: 'Mon, Wed, Fri lifting; Tue DJ practice; Sun hike.',
        2025: 'Mon to Fri a short run before work, Sat climbing, Sun hike.',
    },
    'health/health-notes': {
        2018: 'Started physiotherapy for the left knee.',
        2021: 'Glasses for reading since March.',
        2024: 'Hay fever worse than usual in May and June.',
    },
};

/** Totals worked out from the month's other values, once those are known. */
const DERIVED: Record<string, (month: Map<string, number>) => number> = {
    'finances/expenses': (month) => ['home', 'food', 'car', 'utilities', 'subscriptions', 'going-out', 'pension', 'other-expenses']
        .reduce((sum, key) => sum + (month.get(`finances/${key}`) ?? 0), 0),
    'finances/savings': (month) => (month.get('finances/income') ?? 0) - (month.get('finances/expenses') ?? 0),
};

/** Where a rating usually sits on its scale (0 the lowest, 1 the highest), and how much better or worse it gets. */
function ratingShape(key: string, metric: LifeTemplateMetric): { level: number; change: number } {
    const lower = metric.direction === 'lower';
    const tuned: Record<string, { level: number; change: number }> = {
        'health/hallucinations': { level: 0.05, change: 0 },
        'health/depression': { level: 0.55, change: -0.35 },
        'work/stress': { level: 0.6, change: -0.15 },
        'passions/games': { level: 0.75, change: -0.4 },
        'passions/djing': { level: 0.2, change: 0.5 },
        'passions/hikes': { level: 0.3, change: 0.4 },
    };
    return tuned[key] ?? (lower ? { level: 0.45, change: -0.2 } : { level: 0.5, change: 0.25 });
}

function ratingValue(metric: LifeTemplateMetric, shape: { level: number; change: number }, moment: Moment, drift: number, rng: Rng): number {
    const min = metric.minValue ?? 1;
    const max = metric.maxValue ?? 5;
    const summer = metric.frequency === 'month' && (moment.month === 7 || moment.month === 8) ? 0.06 : 0;
    const level = shape.level + shape.change * moment.progress + summer + drift + spread(rng, 0.3);
    return Math.min(max, Math.max(min, Math.round(min + level * (max - min))));
}

/** The periods a metric is seeded for: `YYYY-MM` up to last month, or `YYYY` up to last year (this year for an outlook, scored at its start). */
function periodsOf(metric: LifeTemplateMetric, today: string): { period: string; moment: Moment }[] {
    const [thisYear, thisMonth] = today.split('-').map(Number);
    if (metric.frequency === 'year') {
        const last = metric.key.startsWith('outlook-') ? thisYear : thisYear - 1;
        const span = Math.max(1, last - FIRST_YEARLY_YEAR);
        return Array.from({ length: last - FIRST_YEARLY_YEAR + 1 }, (_, index) => ({
            period: String(FIRST_YEARLY_YEAR + index),
            moment: { progress: index / span, month: 1, year: FIRST_YEARLY_YEAR + index },
        }));
    }
    const count = (thisYear - FIRST_MONTHLY_YEAR) * 12 + thisMonth - 1;
    return Array.from({ length: count }, (_, index) => {
        const year = FIRST_MONTHLY_YEAR + Math.floor(index / 12);
        const month = (index % 12) + 1;
        return { period: `${year}-${String(month).padStart(2, '0')}`, moment: { progress: index / Math.max(1, count - 1), month, year } };
    });
}

/** The example's areas and every value of their metrics, up to `today` (`YYYY-MM-DD`). */
export function buildLifeSeed(today: string): LifeSeed {
    const catalog = localizeLifeTemplates('en');
    const areas = chooseLifeTemplateAreas(catalog, lifeTemplateChoices(catalog, 'full-example'));
    const rng = createRng(29);
    const values = new Map<string, LifeSeedValue[]>();
    const byPeriod = new Map<string, Map<string, number>>();
    const derived: { key: string; metric: LifeTemplateMetric }[] = [];

    for (const area of areas) {
        for (const metric of area.metrics) {
            const key = `${area.key}/${metric.key}`;
            if (DERIVED[key]) {
                derived.push({ key, metric });
                continue;
            }
            const shape = ratingShape(key, metric);
            let drift = 0;
            if (metric.type === 'text') {
                values.set(key, Object.entries(TEXTS[key] ?? {}).map(([period, text]) => ({ metric: key, period, value: null, text })));
                continue;
            }
            // A formula is worked out from the metrics it reads
            if (metric.type === 'formula') continue;
            const series = periodsOf(metric, today).flatMap(({ period, moment }): LifeSeedValue[] => {
                drift = Math.max(-0.2, Math.min(0.2, drift + spread(rng, 0.08)));
                if (area.key === 'work' && BETWEEN_JOBS.has(period)) return [{ metric: key, period, value: null }];
                let value: number;
                if (metric.type === 'rating') value = ratingValue(metric, shape, moment, drift, rng);
                else if (OTHERS[key]) value = OTHERS[key](moment, rng, period);
                else value = (NUMBERS[key] ?? ((_moment: Moment, random: Rng) => Math.floor(range(random, 0, 10))))(moment, rng);
                const totals = byPeriod.get(period) ?? new Map<string, number>();
                totals.set(key, value);
                byPeriod.set(period, totals);
                return chance(rng, 0.05) ? [] : [{ metric: key, period, value }];
            });
            values.set(key, series);
        }
    }
    // In order: savings read the expenses worked out just before them
    for (const { key, metric } of derived) {
        values.set(key, periodsOf(metric, today).map(({ period }) => {
            const totals = byPeriod.get(period) ?? new Map<string, number>();
            const value = DERIVED[key](totals);
            totals.set(key, value);
            return { metric: key, period, value };
        }));
    }
    // A metric that ended has no values after its last day
    for (const [key, end] of Object.entries(ENDS)) values.set(key, (values.get(key) ?? []).filter((item) => periodStart(item.period) <= end));
    const logs = buildLifeLogSeed(today);
    // A log metric's years with items are fed by its log: only the years before the log keep a value typed by hand
    for (const area of areas) {
        for (const metric of area.metrics.filter((each) => each.type === 'log')) {
            const firstYear = Math.min(...(logs.get(logKeyOf(areas, metric)) ?? []).flatMap((item) => (item.occurredOn ? [Number(item.occurredOn.slice(0, 4))] : [])));
            const key = `${area.key}/${metric.key}`;
            values.set(key, (values.get(key) ?? []).filter((item) => Number(item.period.slice(0, 4)) < firstYear));
        }
    }
    return { areas, values, predecessors: [oldHappiness(areas)], logs };
}

/** The `area/log` key of the example's log a log metric reads, found by its names. */
function logKeyOf(areas: readonly LifeTemplateArea[], metric: LifeTemplateMetric): string {
    const area = areas.find((each) => each.name === metric.log?.area);
    return `${area?.key}/${area?.logs.find((log) => log.name === metric.log?.log)?.key}`;
}

/** The Happiness rated out of 10 before the example's, each month of 2017 and 2018. */
function oldHappiness(areas: readonly LifeTemplateArea[]): LifeSeedPredecessor {
    const [areaKey, metricKey] = OLD_HAPPINESS.key.split('/');
    const successor = areas.find((area) => area.key === areaKey)!.metrics.find((metric) => metric.key === metricKey)!;
    const metric: LifeTemplateMetric = { ...successor, maxValue: OLD_HAPPINESS.max, labels: [], scale: null, helpText: null };
    const rng = createRng(17);
    const months = Array.from({ length: (OLD_HAPPINESS.to - OLD_HAPPINESS.from + 1) * 12 }, (_, index) =>
        `${OLD_HAPPINESS.from + Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, '0')}`);
    const values = months.flatMap((period): LifeSeedValue[] => (chance(rng, 0.05) ? [] : [{ metric: OLD_HAPPINESS.key, period, value: Math.round(range(rng, 4, 9)) }]));
    return { successor: OLD_HAPPINESS.key, metric, successorStartsOn: `${OLD_HAPPINESS.to + 1}-01-01`, values };
}

/**
 * Every seeded value that its metric would refuse, as `area/metric period value`: a number off its definition, or a text
 * for another type; and every log item its log would refuse.
 */
export function findInvalidLifeValues(seed: LifeSeed): string[] {
    return seed.areas.flatMap((area) => area.metrics.flatMap((metric) => {
        const definition = definitionOf(storedDefinition(resolveDefinition(null, { ...metric, labels: metric.labels })));
        const refused = (item: LifeSeedValue) => (item.text === undefined
            ? item.value !== null && !valueFits(definition, item.value)
            : metric.type !== 'text' || item.value !== null || item.text.length === 0 || item.text.length > LIFE_TEXT_VALUE_MAX_LENGTH);
        return (seed.values.get(`${area.key}/${metric.key}`) ?? []).filter(refused).map((item) => `${item.metric} ${item.period} ${item.value ?? item.text}`);
    })).concat(seed.predecessors.flatMap(({ metric, values }) => {
        const definition = definitionOf(storedDefinition(resolveDefinition(null, metric)));
        return values.filter((item) => item.value !== null && !valueFits(definition, item.value)).map((item) => `${item.metric} (before) ${item.period} ${item.value}`);
    })).concat(findInvalidLifeLogItems(seed.areas, seed.logs));
}

export function countLifeValues(seed: LifeSeed): number {
    return [...seed.values.values(), ...seed.predecessors.map((predecessor) => predecessor.values)].reduce((sum, series) => sum + series.length, 0);
}

/** A period as `life_metric_values.period_start` keeps it: its first day. */
const periodStart = (period: string) => (period.length === 4 ? `${period}-01-01` : `${period}-01`);

/** Writes the shared scales the example's ratings use as test's scale presets, by name. */
async function insertScales(seed: LifeSeed): Promise<Map<string, number>> {
    const scales = new Map<string, number>();
    for (const metric of seed.areas.flatMap((area) => area.metrics)) {
        if (!metric.scale || scales.has(metric.scale)) continue;
        const [{ id }] = await query<{ id: number }>(
            'INSERT INTO life_scales (user_id, name, min_value, max_value, labels) VALUES ($1, $2, $3, $4, $5) RETURNING id',
            [TEST, metric.scale, metric.minValue, metric.maxValue, JSON.stringify(metric.labels)],
        );
        scales.set(metric.scale, id);
    }
    return scales;
}

/** Writes a metric of an area and its values; the id it was given. */
async function insertMetric(
    areaId: number,
    subAreaId: number | null,
    metric: LifeTemplateMetric,
    extra: {
        position: number; scaleId: number | null; startsOn: string | null; endsOn: string | null; replaces: number | null; archived: boolean;
        logId?: number; logFieldId?: number | null;
    },
    values: readonly LifeSeedValue[],
    /** The area's metrics so far by name, which a formula reads. */
    named: ReadonlyMap<string, number> = new Map(),
): Promise<number> {
    const definition = storedDefinition(resolveDefinition(null, { ...metric, labels: metric.labels }));
    const formula = metric.formula === null ? null : lifeFormulaFromNames(metric.formula, (name) => named.get(name));
    const [{ id: metricId }] = await query<{ id: number }>(
        `INSERT INTO life_metrics (area_id, sub_area_id, name, help_text, type, frequency, direction, min_value, max_value, unit, labels, position,
                                   scale_id, starts_on, ends_on, replaces_metric_id, archived_at, formula, check_in, log_id, log_field_id, planned_days)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22) RETURNING id`,
        [areaId, subAreaId, metric.name, metric.helpText, definition.type, metric.frequency, metric.direction, definition.minValue, definition.maxValue,
            definition.unit, JSON.stringify(definition.labels), extra.position, extra.scaleId, extra.startsOn, extra.endsOn, extra.replaces,
            extra.archived ? new Date() : null, formula, formula === null && definition.type !== 'log', extra.logId ?? null, extra.logFieldId ?? null,
            metric.plannedDays ?? []],
    );
    if (formula !== null) {
        await query('INSERT INTO life_metric_inputs (metric_id, input_metric_id) SELECT $1, unnest($2::int[])', [metricId, lifeFormulaInputs(parseLifeFormula(formula))]);
    }
    await insertValues(metricId, definition.type === 'choice', values);
    return metricId;
}

/** The journal's tags whose entries an area shows next to its metrics (slice 7), among those test's entries carry. */
export const LIFE_SEED_AREA_TAGS: Readonly<Record<string, readonly string[]>> = {
    life: ['gratitude', 'reflection'],
    socials: ['family', 'love'],
    travels: ['travel'],
};
/** The metric test's latest entries are notes on (slice 7): each linked to its month. */
export const LIFE_SEED_NOTED_METRIC = 'life/happiness';
const LIFE_SEED_NOTES = 3;

/** A counter of test's entries tagged `friends` in Socials (slice 8), with counts typed by hand for 2015, before the journal. */
export const LIFE_SEED_COUNTER = { area: 'socials', name: 'Friend events', tags: ['friends'], typedYear: 2015 } as const;
/** The log whose latest item done gets test's latest `travel` entry as an entry about it (slice 8). */
export const LIFE_SEED_ITEM_NOTE_AREA = 'travels';

/**
 * Writes the example's scale presets, areas, sub-areas, metrics (and the one a metric succeeds), values and logs for test
 * (1); then a counter of tagged entries, and an entry about a trip (slice 8).
 */
export async function insertLife(seed: LifeSeed): Promise<void> {
    const scales = await insertScales(seed);
    // Log metrics come last, once every area has its logs (Finances reads the Trips of Travels)
    const fedLater: (() => Promise<void>)[] = [];
    for (const [areaPosition, area] of seed.areas.entries()) {
        const [{ id: areaId }] = await query<{ id: number }>(
            `INSERT INTO life_areas (user_id, name, icon, color, description, position, tags) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
            [TEST, area.name, area.icon, area.color, area.description, areaPosition, LIFE_SEED_AREA_TAGS[area.key] ?? []],
        );
        const subAreaIds = new Map<string, number>();
        for (const [position, subArea] of area.subAreas.entries()) {
            const [{ id }] = await query<{ id: number }>(
                'INSERT INTO life_sub_areas (area_id, name, position) VALUES ($1, $2, $3) RETURNING id',
                [areaId, subArea.name, position],
            );
            subAreaIds.set(subArea.key, id);
        }
        const named = new Map<string, number>();
        for (const [position, metric] of area.metrics.entries()) {
            const key = `${area.key}/${metric.key}`;
            const subAreaId = metric.subArea ? subAreaIds.get(metric.subArea) ?? null : null;
            if (metric.type === 'log') {
                fedLater.push(async () => {
                    const feed = await logFeedOf(metric);
                    await insertMetric(areaId, subAreaId, metric, { position, scaleId: null, startsOn: null, endsOn: null, replaces: null, archived: false, ...feed }, seed.values.get(key) ?? []);
                });
                continue;
            }
            const before = seed.predecessors.find((predecessor) => predecessor.successor === key);
            const replaces = before
                ? await insertMetric(areaId, subAreaId, before.metric, {
                    position, scaleId: null, startsOn: null, endsOn: dayBefore(before.successorStartsOn), replaces: null, archived: true,
                }, before.values)
                : null;
            const metricId = await insertMetric(areaId, subAreaId, metric, {
                position,
                scaleId: metric.scale ? scales.get(metric.scale) ?? null : null,
                startsOn: before?.successorStartsOn ?? null,
                endsOn: ENDS[key] ?? null,
                replaces,
                archived: false,
            }, seed.values.get(key) ?? [], named);
            named.set(metric.name, metricId);
            if (key === LIFE_SEED_NOTED_METRIC) await insertNotes(metricId);
        }
        await insertLifeLogs(areaId, area, seed.logs);
        if (area.key === LIFE_SEED_COUNTER.area) await insertCounter(areaId, area.metrics.length);
        if (area.key === LIFE_SEED_ITEM_NOTE_AREA) await insertItemNote(areaId);
    }
    for (const insert of fedLater) await insert();
}

/** The ids of test's log, and of its field, a log metric of the example reads, found by their names. */
async function logFeedOf(metric: LifeTemplateMetric): Promise<{ logId: number; logFieldId: number | null }> {
    const [feed] = await query<{ logId: number; logFieldId: number | null }>(
        `SELECT l.id AS "logId", f.id AS "logFieldId" FROM life_logs l JOIN life_areas a ON a.id = l.area_id
           LEFT JOIN life_log_fields f ON f.log_id = l.id AND f.name = $4
          WHERE a.user_id = $1 AND a.name = $2 AND l.name = $3`,
        [TEST, metric.log?.area, metric.log?.log, metric.log?.field],
    );
    return feed!;
}

/** The counter, last in its area, never asked in the check-in, with a count typed for each month of a year before the journal. */
async function insertCounter(areaId: number, position: number): Promise<void> {
    const [{ id }] = await query<{ id: number }>(
        `INSERT INTO life_metrics (area_id, name, help_text, type, frequency, direction, min_value, position, check_in, counter_tags)
         VALUES ($1, $2, 'Dinners, trips and evenings out with friends', 'counter', 'month', 'neutral', 0, $3, FALSE, $4) RETURNING id`,
        [areaId, LIFE_SEED_COUNTER.name, position, LIFE_SEED_COUNTER.tags],
    );
    const typed = Array.from({ length: 12 }, (_, month) => ({
        metric: `${LIFE_SEED_COUNTER.area}/friend-events`, period: `${LIFE_SEED_COUNTER.typedYear}-${String(month + 1).padStart(2, '0')}`, value: (month * 7) % 5,
    }));
    await insertValues(id, false, typed);
}

/** Links test's latest `travel` entry to the latest item done of the area's logs, as an entry about it. */
async function insertItemNote(areaId: number): Promise<void> {
    await query(
        `INSERT INTO life_entry_links (entry_id, log_item_id)
         SELECT e.id, i.id
           FROM (SELECT id FROM entries WHERE user_id = $1 AND deleted_at IS NULL AND sealed_until IS NULL AND 'travel' = ANY(tags)
                  ORDER BY date DESC, id DESC LIMIT 1) e,
                (SELECT i.id FROM life_log_items i JOIN life_logs l ON l.id = i.log_id
                  WHERE l.area_id = $2 AND i.status = 'done' ORDER BY i.occurred_on DESC NULLS LAST, i.id DESC LIMIT 1) i`,
        [TEST, areaId],
    );
}

/** Links test's latest open entries to their month of a monthly metric, as notes on its values. */
async function insertNotes(metricId: number): Promise<void> {
    await query(
        `INSERT INTO life_entry_links (entry_id, metric_id, period_start)
         SELECT e.id, $2, date_trunc('month', e.date)::date FROM entries e
          WHERE e.user_id = $1 AND e.deleted_at IS NULL AND e.sealed_until IS NULL
          ORDER BY e.date DESC, e.id DESC LIMIT $3`,
        [TEST, metricId, LIFE_SEED_NOTES],
    );
}

/** Writes a metric's values: numbers, a choice's option keys, or texts; neither for a period that does not apply. */
async function insertValues(metricId: number, choice: boolean, values: readonly LifeSeedValue[]): Promise<void> {
    const columns = ['metric_id', 'period_start', 'number_value', 'choice_value', 'text_value', 'not_applicable'];
    for (let start = 0; start < values.length; start += 500) {
        const batch = values.slice(start, start + 500);
        const parameters: unknown[] = [];
        const rows = batch.map((item, row) => {
            const number = item.value === null || choice ? null : String(item.value);
            parameters.push(metricId, periodStart(item.period), number, choice ? item.value : null, item.text ?? null, item.value === null && item.text === undefined);
            return `(${columns.map((_, column) => `$${row * columns.length + column + 1}`).join(', ')})`;
        });
        await query(`INSERT INTO life_metric_values (${columns.join(', ')}) VALUES ${rows.join(', ')}`, parameters);
    }
}

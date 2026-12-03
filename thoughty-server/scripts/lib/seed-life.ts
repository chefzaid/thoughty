/**
 * Life tracking for the development seed (ADR 0029): the full example template (`full-example`, every area and metric
 * of the catalogue, in English) applied to test (1), with values from January 2019 to last month for the monthly
 * metrics and from 2016 for the yearly ones. Values are deterministic: each metric follows its own slow trend with
 * some noise; about one cell in twenty is left without data, the Work ratings are not applicable for the five months
 * between two jobs in 2020, and the current month (and year) is left to fill in.
 */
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
import { query } from './db';

const TEST = 1;
const FIRST_MONTHLY_YEAR = 2019;
const FIRST_YEARLY_YEAR = 2016;
/** Months between two jobs: the Work ratings do not apply then. */
const BETWEEN_JOBS = new Set(['2020-04', '2020-05', '2020-06', '2020-07', '2020-08']);

export interface LifeSeedValue {
    metric: string;
    period: string;
    value: number | null;
}

export interface LifeSeed {
    areas: LifeTemplateArea[];
    /** By `area/metric` key. */
    values: Map<string, LifeSeedValue[]>;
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
            const series = periodsOf(metric, today).flatMap(({ period, moment }): LifeSeedValue[] => {
                drift = Math.max(-0.2, Math.min(0.2, drift + spread(rng, 0.08)));
                if (area.key === 'work' && BETWEEN_JOBS.has(period)) return [{ metric: key, period, value: null }];
                const value = metric.type === 'rating'
                    ? ratingValue(metric, shape, moment, drift, rng)
                    : (NUMBERS[key] ?? ((_moment: Moment, random: Rng) => Math.floor(range(random, 0, 10))))(moment, rng);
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
    return { areas, values };
}

/** Every seeded value that its metric would refuse, as `area/metric period value`. */
export function findInvalidLifeValues(seed: LifeSeed): string[] {
    return seed.areas.flatMap((area) => area.metrics.flatMap((metric) => {
        const definition = definitionOf(storedDefinition(resolveDefinition(null, { ...metric, labels: metric.labels })));
        return (seed.values.get(`${area.key}/${metric.key}`) ?? [])
            .filter((item) => item.value !== null && !valueFits(definition, item.value))
            .map((item) => `${item.metric} ${item.period} ${item.value}`);
    }));
}

export function countLifeValues(seed: LifeSeed): number {
    return [...seed.values.values()].reduce((sum, series) => sum + series.length, 0);
}

/** A period as `life_metric_values.period_start` keeps it: its first day. */
const periodStart = (period: string) => (period.length === 4 ? `${period}-01-01` : `${period}-01`);

/** Writes the example's areas, sub-areas, metrics and values for test (1). */
export async function insertLife(seed: LifeSeed): Promise<void> {
    for (const [areaPosition, area] of seed.areas.entries()) {
        const [{ id: areaId }] = await query<{ id: number }>(
            `INSERT INTO life_areas (user_id, name, icon, color, description, position) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
            [TEST, area.name, area.icon, area.color, area.description, areaPosition],
        );
        const subAreaIds = new Map<string, number>();
        for (const [position, subArea] of area.subAreas.entries()) {
            const [{ id }] = await query<{ id: number }>(
                'INSERT INTO life_sub_areas (area_id, name, position) VALUES ($1, $2, $3) RETURNING id',
                [areaId, subArea.name, position],
            );
            subAreaIds.set(subArea.key, id);
        }
        for (const [position, metric] of area.metrics.entries()) {
            const definition = storedDefinition(resolveDefinition(null, { ...metric, labels: metric.labels }));
            const [{ id: metricId }] = await query<{ id: number }>(
                `INSERT INTO life_metrics (area_id, sub_area_id, name, help_text, type, frequency, direction, min_value, max_value, unit, labels, position)
                 VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) RETURNING id`,
                [areaId, metric.subArea ? subAreaIds.get(metric.subArea) ?? null : null, metric.name, metric.helpText, definition.type, metric.frequency,
                    metric.direction, definition.minValue, definition.maxValue, definition.unit, JSON.stringify(definition.labels), position],
            );
            await insertValues(metricId, seed.values.get(`${area.key}/${metric.key}`) ?? []);
        }
    }
}

async function insertValues(metricId: number, values: readonly LifeSeedValue[]): Promise<void> {
    for (let start = 0; start < values.length; start += 500) {
        const batch = values.slice(start, start + 500);
        const parameters: unknown[] = [];
        const rows = batch.map((item, row) => {
            parameters.push(metricId, periodStart(item.period), item.value === null ? null : String(item.value), item.value === null);
            return `($${row * 4 + 1}, $${row * 4 + 2}, $${row * 4 + 3}, $${row * 4 + 4})`;
        });
        await query(`INSERT INTO life_metric_values (metric_id, period_start, number_value, not_applicable) VALUES ${rows.join(', ')}`, parameters);
    }
}

/**
 * Life tracking slice 14 for the development seed: state spans and life events. test's jobs and relationships become
 * life eras with an area and a state (Employed in Work, In a relationship in Socials), following the months the seed's
 * Work ratings apply and the In a relationship metric says yes; a Months together formula in Socials measures the
 * share of each year in a relationship; and a dozen of the journal's moments are marked as life events, good and hard.
 * Slice 14b adds last year's and this year's outlooks: the score hoped for the life as a whole and three areas, and
 * intentions in the writer's words, and markers typed beside a month's value where a life event would be too broad
 * (a breakup in Love life, a layoff in Work's Stress).
 */
import { query } from './db';

const TEST = 1;

/** The eras that are state spans, each in its area; an era without an end is still going on. */
export const LIFE_SEED_STATE_SPANS: readonly { name: string; area: string; state: string; start: string; end: string | null; emoji: string }[] = [
    { name: 'At Northwind', area: 'Work', state: 'Employed', start: '2015-03-14', end: '2020-03-31', emoji: '💼' },
    { name: 'At Brightpath', area: 'Work', state: 'Employed', start: '2020-09-01', end: null, emoji: '🚀' },
    { name: 'With Jordan', area: 'Socials', state: 'In a relationship', start: '2019-03-01', end: '2020-06-30', emoji: '💞' },
    { name: 'With Taylor', area: 'Socials', state: 'In a relationship', start: '2021-09-01', end: '2023-02-28', emoji: '💞' },
    { name: 'With Morgan', area: 'Socials', state: 'In a relationship', start: '2024-05-01', end: null, emoji: '💞' },
];

/** The journal's moments marked as life events: the day of the entry, its area (by name) and its impact. */
export const LIFE_SEED_EVENTS: readonly { date: string; area: string | null; impact: number }[] = [
    { date: '2015-03-14', area: 'Work', impact: 1 },
    { date: '2016-04-17', area: 'Work', impact: 2 },
    { date: '2017-05-19', area: 'Life', impact: 2 },
    { date: '2018-03-31', area: 'Life', impact: 1 },
    { date: '2019-03-09', area: null, impact: 1 },
    { date: '2019-10-19', area: 'Health', impact: -1 },
    { date: '2020-03-19', area: 'Life', impact: -2 },
    { date: '2020-06-14', area: 'Socials', impact: -1 },
    { date: '2021-06-25', area: 'Socials', impact: 2 },
    { date: '2021-09-30', area: 'Finances', impact: 2 },
    { date: '2022-10-11', area: 'Socials', impact: 2 },
    { date: '2025-10-04', area: 'Work', impact: 1 },
    { date: '2025-11-14', area: 'Socials', impact: 2 },
];

/** The outlooks of last year (`yearsAgo` 1) and this one: the life as a whole (`area` null) or an area, a hope and intentions. */
export const LIFE_SEED_OUTLOOKS: readonly { yearsAgo: number; area: string | null; hope: number | null; intention: string | null }[] = [
    { yearsAgo: 1, area: null, hope: 7, intention: 'Make room for rest, and stop saying yes to everything.' },
    { yearsAgo: 1, area: 'Work', hope: 8, intention: 'Lead the migration project and mentor someone new.' },
    { yearsAgo: 1, area: 'Socials', hope: 6, intention: null },
    { yearsAgo: 0, area: null, hope: 8, intention: 'A calmer year: fewer plans, more evenings at home.' },
    { yearsAgo: 0, area: 'Health', hope: 7, intention: 'Run twice a week and sleep before midnight.' },
    { yearsAgo: 0, area: 'Finances', hope: 6, intention: 'Save a fifth of every pay.' },
];

/** Markers typed beside a monthly value (`2 | breakup`): the area and metric by name, the month and the marker's words. */
export const LIFE_SEED_MARKERS: readonly { area: string; metric: string; month: string; marker: string }[] = [
    { area: 'Socials', metric: 'Love life', month: '2020-06', marker: 'breakup' },
    { area: 'Socials', metric: 'Love life', month: '2024-05', marker: 'met Morgan' },
    { area: 'Work', metric: 'Stress', month: '2020-03', marker: 'laid off' },
];

/** The formula measuring each year's months in a relationship from the state spans. */
export const LIFE_SEED_SHARE_FORMULA = { area: 'Socials', name: 'Months together', formula: 'round(share("In a relationship") * 12, 1)' } as const;

/** Writes test's state spans, the Months together formula and the life events, once the example's areas and the journal are in. */
export async function insertLifeTimeline(): Promise<number> {
    const areaId = async (name: string | null) => {
        if (name === null) return null;
        const [row] = await query<{ id: number }>('SELECT id FROM life_areas WHERE user_id = $1 AND name = $2', [TEST, name]);
        return row?.id ?? null;
    };
    for (const span of LIFE_SEED_STATE_SPANS) {
        await query(
            'INSERT INTO life_eras (user_id, name, start_date, end_date, emoji, area_id, state) VALUES ($1, $2, $3, $4, $5, $6, $7)',
            [TEST, span.name, span.start, span.end, span.emoji, await areaId(span.area), span.state],
        );
    }
    const socials = await areaId(LIFE_SEED_SHARE_FORMULA.area);
    if (socials !== null) {
        await query(
            `INSERT INTO life_metrics (area_id, name, type, frequency, direction, formula, check_in, position)
             SELECT $1, $2, 'formula', 'year', 'neutral', $3, FALSE, COALESCE(MAX(position) + 1, 0) FROM life_metrics WHERE area_id = $1`,
            [socials, LIFE_SEED_SHARE_FORMULA.name, LIFE_SEED_SHARE_FORMULA.formula],
        );
    }
    let marked = 0;
    for (const event of LIFE_SEED_EVENTS) {
        const [entry] = await query<{ id: number }>(
            'SELECT id FROM entries WHERE user_id = $1 AND date = $2 AND deleted_at IS NULL ORDER BY index, id LIMIT 1',
            [TEST, event.date],
        );
        if (!entry) continue;
        await query('INSERT INTO life_events (user_id, entry_id, area_id, impact) VALUES ($1, $2, $3, $4)', [TEST, entry.id, await areaId(event.area), event.impact]);
        marked += 1;
    }
    // One statement each: an area found by name (none for the life as a whole, or one the example lacks)
    await query(
        `INSERT INTO life_year_outlooks (user_id, year, area_id, hope, intention)
         SELECT $1::int, $2::int - o.years_ago, a.id, o.hope, o.intention
           FROM jsonb_to_recordset($3::jsonb) AS o(years_ago int, area text, hope int, intention text)
           LEFT JOIN life_areas a ON a.user_id = $1 AND a.name = o.area`,
        [TEST, new Date().getFullYear(), JSON.stringify(LIFE_SEED_OUTLOOKS.map(({ yearsAgo, ...outlook }) => ({ years_ago: yearsAgo, ...outlook })))],
    );
    await query(
        `UPDATE life_metric_values v SET marker = s.marker
           FROM jsonb_to_recordset($2::jsonb) AS s(area text, metric text, month text, marker text)
           JOIN life_areas a ON a.user_id = $1 AND a.name = s.area
           JOIN life_metrics m ON m.area_id = a.id AND m.name = s.metric
          WHERE v.metric_id = m.id AND v.period_start = (s.month || '-01')::date`,
        [TEST, JSON.stringify(LIFE_SEED_MARKERS)],
    );
    return marked;
}

/**
 * Life tracking slice 12 for the development seed: Happiness's target, a daily habit with a streak running to
 * yesterday, and goals on a metric, a log and the workout program's lifting days. The workout program itself (lifting,
 * cardio and days off planned on their days of the week) comes with the template's metrics.
 */
import { query } from './db';

const TEST = 1;
/** Happiness aims for 4 out of 5 each month. */
export const LIFE_SEED_HAPPINESS_TARGET = 4;
/** The daily habit, in Health, checked off on most days of the last weeks. */
export const LIFE_SEED_HABIT = { area: 'Health', name: 'Stretched', days: 45 } as const;

/** The day `offset` days before `today` (`YYYY-MM-DD`). */
function daysBefore(today: string, offset: number): string {
    const date = new Date(`${today}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() - offset);
    return date.toISOString().slice(0, 10);
}

/**
 * The habit's days: yes on most of the last `LIFE_SEED_HABIT.days` days, no on a few, nothing on some, and yes on the
 * six days up to yesterday so a streak shows; today is left to check off.
 */
export function habitDays(today: string): { day: string; done: boolean }[] {
    const days: { day: string; done: boolean }[] = [];
    for (let offset = LIFE_SEED_HABIT.days; offset >= 1; offset -= 1) {
        if (offset > 6 && offset % 9 === 0) continue;
        days.push({ day: daysBefore(today, offset), done: offset <= 6 || offset % 4 !== 0 });
    }
    return days;
}

/** The id of one of test's tracked metrics, by its area's and its own name. */
async function metricId(area: string, name: string): Promise<number | null> {
    const [row] = await query<{ id: number }>(
        `SELECT m.id FROM life_metrics m JOIN life_areas a ON a.id = m.area_id
          WHERE a.user_id = $1 AND a.name = $2 AND m.name = $3 AND m.archived_at IS NULL`,
        [TEST, area, name],
    );
    return row?.id ?? null;
}

/** Writes Happiness's target, the daily habit with its days, and test's goals, once the example's areas and logs are in. */
export async function insertLifeGoals(today: string): Promise<void> {
    const happiness = await metricId('Life', 'Happiness');
    if (happiness !== null) await query('UPDATE life_metrics SET target = $2 WHERE id = $1', [happiness, LIFE_SEED_HAPPINESS_TARGET]);

    const [health] = await query<{ id: number }>('SELECT id FROM life_areas WHERE user_id = $1 AND name = $2', [TEST, LIFE_SEED_HABIT.area]);
    let habit: number | null = null;
    if (health) {
        const [{ id }] = await query<{ id: number }>(
            `INSERT INTO life_metrics (area_id, name, help_text, type, frequency, direction, min_value, max_value, position, habit)
             VALUES ($1, $2, 'Ten minutes of stretching', 'boolean', 'day', 'higher', 0, 1,
                     (SELECT COALESCE(MAX(position) + 1, 0) FROM life_metrics WHERE area_id = $1), TRUE) RETURNING id`,
            [health.id, LIFE_SEED_HABIT.name],
        );
        habit = id;
        const days = habitDays(today);
        await query(
            `INSERT INTO life_metric_values (metric_id, period_start, number_value)
             SELECT $1, day::date, done::int FROM unnest($2::text[], $3::boolean[]) AS days(day, done)`,
            [id, days.map((item) => item.day), days.map((item) => item.done)],
        );
    }

    const lifting = await metricId('Workout', 'Lifting days');
    const [books] = await query<{ id: number }>(
        `SELECT l.id FROM life_logs l JOIN life_areas a ON a.id = l.area_id WHERE a.user_id = $1 AND l.name = 'Books'`,
        [TEST],
    );
    const goals: [string | null, number | null, number | null, string, string, number, string][] = [
        [null, happiness, null, 'average', 'at_least', LIFE_SEED_HAPPINESS_TARGET, 'year'],
        ['Read more', null, books?.id ?? null, 'count', 'at_least', 12, 'year'],
        [null, lifting, null, 'total', 'at_least', 150, 'year'],
        [null, habit, null, 'count', 'at_least', 20, 'month'],
    ];
    for (const [name, metric, log, measure, comparison, target, span] of goals) {
        if (metric === null && log === null) continue;
        await query(
            `INSERT INTO life_goals (user_id, name, metric_id, log_id, measure, comparison, target, span) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
            [TEST, name, metric, log, measure, comparison, target, span],
        );
    }
}

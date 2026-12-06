/**
 * Life tracking slice 13 for the development seed: how much Life and Happiness count in the scores, and two dashboards:
 * an Overview (the life and area scores, the wheel of life, Happiness's chart, the goals, the habits, and the journal's
 * activity and moods) and a Money one (net worth, the savings rate, the savings month by month and the latest purchases).
 */
import { query } from './db';

const TEST = 1;
/** Life counts twice in the life score, and Happiness three times in Life's score. */
export const LIFE_SEED_WEIGHTS = { area: { name: 'Life', weight: 2 }, metric: { area: 'Life', name: 'Happiness', weight: 3 } } as const;

type Widget = { kind: string; metric?: [string, string]; log?: string; chart?: string; span?: string };

/** The seed's dashboards, in their order, each with its widgets in theirs. */
export const LIFE_SEED_DASHBOARDS: readonly { name: string; widgets: readonly Widget[] }[] = [
    {
        name: 'Overview',
        widgets: [
            { kind: 'scores', chart: 'line', span: 'month' },
            { kind: 'wheel', span: 'year' },
            { kind: 'metric', metric: ['Life', 'Happiness'], chart: 'line' },
            { kind: 'goals' },
            { kind: 'habits' },
            { kind: 'activity' },
            { kind: 'moods' },
        ],
    },
    {
        name: 'Money',
        widgets: [
            { kind: 'latest', metric: ['Assets', 'Net worth'] },
            { kind: 'metric', metric: ['Finances', 'Savings rate'], chart: 'bar' },
            { kind: 'metric', metric: ['Finances', 'Savings'], chart: 'heatmap' },
            { kind: 'log', log: 'Purchases' },
        ],
    },
];

/** Writes the weights and test's dashboards, once the example's areas, metrics and logs are in. */
export async function insertLifeDashboards(): Promise<void> {
    await query('UPDATE life_areas SET score_weight = $3 WHERE user_id = $1 AND name = $2', [TEST, LIFE_SEED_WEIGHTS.area.name, LIFE_SEED_WEIGHTS.area.weight]);
    const { metric } = LIFE_SEED_WEIGHTS;
    await query(
        `UPDATE life_metrics m SET score_weight = $4 FROM life_areas a
          WHERE a.id = m.area_id AND a.user_id = $1 AND a.name = $2 AND m.name = $3 AND m.archived_at IS NULL`,
        [TEST, metric.area, metric.name, metric.weight],
    );
    for (const [position, dashboard] of LIFE_SEED_DASHBOARDS.entries()) {
        const [{ id }] = await query<{ id: number }>(
            'INSERT INTO life_dashboards (user_id, name, position) VALUES ($1, $2, $3) RETURNING id',
            [TEST, dashboard.name, position],
        );
        let place = 0;
        for (const widget of dashboard.widgets) {
            const metricId = widget.metric ? await idOf(
                `SELECT m.id FROM life_metrics m JOIN life_areas a ON a.id = m.area_id
                  WHERE a.user_id = $1 AND a.name = $2 AND m.name = $3 AND m.archived_at IS NULL`,
                [TEST, ...widget.metric],
            ) : null;
            const logId = widget.log ? await idOf(
                'SELECT l.id FROM life_logs l JOIN life_areas a ON a.id = l.area_id WHERE a.user_id = $1 AND l.name = $2',
                [TEST, widget.log],
            ) : null;
            // A widget whose metric or log the example does not have is left out
            if ((widget.metric && metricId === null) || (widget.log && logId === null)) continue;
            await query(
                `INSERT INTO life_dashboard_widgets (dashboard_id, kind, metric_id, log_id, chart, span, position)
                 VALUES ($1, $2, $3, $4, $5, $6, $7)`,
                [id, widget.kind, metricId, logId, widget.chart ?? null, widget.span ?? null, place],
            );
            place += 1;
        }
    }
}

async function idOf(sql: string, parameters: unknown[]): Promise<number | null> {
    const [row] = await query<{ id: number }>(sql, parameters);
    return row?.id ?? null;
}

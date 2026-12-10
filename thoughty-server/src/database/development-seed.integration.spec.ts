import { execFile } from 'node:child_process';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { hashRefreshToken } from '@/modules/auth/services/auth-session.service';
import {
  createPostgresTestDatabase,
  describePostgres,
  type PostgresTestDatabase,
} from './postgres-test-database.test-helpers';

const run = promisify(execFile);
const SERVER_ROOT = join(__dirname, '..', '..');
/** Compiling the seed with ts-node and writing about ten thousand entries takes around half a minute. */
const SEED_TIMEOUT_MS = 240_000;

/**
 * `npm run db:seed` writes raw SQL, so a migration that renames or drops a column it uses breaks the seed without
 * any unit spec noticing. This runs the real script against a freshly migrated database of its own.
 */
describePostgres('Development seed on a migrated database', () => {
  let database: PostgresTestDatabase;

  afterAll(async () => { await database?.drop(); });

  it('seeds every account, the sessions, the community data and Life tracking', async () => {
    database = await createPostgresTestDatabase();
    const url = new URL(database.url);
    await run('npm', ['run', 'db:seed'], {
      cwd: SERVER_ROOT,
      timeout: SEED_TIMEOUT_MS,
      maxBuffer: 16 * 1024 * 1024,
      env: {
        ...process.env,
        POSTGRES_HOST: url.hostname,
        POSTGRES_PORT: url.port || '5432',
        POSTGRES_USER: decodeURIComponent(url.username),
        POSTGRES_PASSWORD: decodeURIComponent(url.password),
        POSTGRES_DB: url.pathname.slice(1),
        // No object storage here: the seed skips attachments rather than wait for one.
        S3_ENDPOINT: 'http://127.0.0.1:9',
      },
    });

    const query = async (sql: string, parameters: unknown[] = []) => (await database.dataSource.query(sql, parameters)) as Array<Record<string, string>>;
    expect((await query('SELECT username FROM users ORDER BY id')).map((row) => row.username)).toEqual(['test', 'maya', 'sam', 'leo', 'newbie']);
    // The extra sessions are stored the way the auth service looks them up.
    const sessions = await query('SELECT token_hash FROM refresh_tokens WHERE user_id = 1 ORDER BY token_hash');
    expect(sessions.map((row) => row.token_hash)).toEqual(
      ['seed-session-laptop', 'seed-session-phone'].map(hashRefreshToken).sort(),
    );
    const [counts] = await query(`SELECT
      (SELECT COUNT(*) FROM entries WHERE user_id = 1) AS entries,
      (SELECT COUNT(*) FROM user_follows) AS follows,
      (SELECT COUNT(*) FROM life_areas WHERE user_id = 1) AS areas,
      (SELECT COUNT(*) FROM life_metric_values) AS life_values,
      (SELECT COUNT(*) FROM life_metric_values WHERE choice_value IS NOT NULL) AS choices,
      (SELECT COUNT(*) FROM life_metric_values WHERE text_value IS NOT NULL) AS texts,
      (SELECT COUNT(*) FROM life_scales WHERE user_id = 1) AS scales,
      (SELECT COUNT(*) FROM life_metrics WHERE scale_id IS NOT NULL) AS scaled,
      (SELECT COUNT(*) FROM life_metrics WHERE replaces_metric_id IS NOT NULL) AS successors,
      (SELECT COUNT(*) FROM life_metrics WHERE ends_on IS NOT NULL AND archived_at IS NULL) AS ended,
      (SELECT COUNT(*) FROM life_logs) AS logs,
      (SELECT COUNT(*) FROM life_log_items) AS items,
      (SELECT COUNT(*) FROM life_log_items WHERE status = 'wishlist') AS wishes,
      (SELECT COUNT(*) FROM life_log_item_values WHERE choice_value IS NOT NULL) AS item_choices,
      (SELECT COUNT(*) FROM life_log_item_values WHERE number_value IS NOT NULL) AS item_numbers,
      (SELECT COUNT(*) FROM life_metrics WHERE type = 'counter' AND counter_tags = '{friends}' AND NOT check_in) AS counters,
      (SELECT COUNT(*) FROM life_entry_links WHERE log_item_id IS NOT NULL) AS item_notes,
      (SELECT COUNT(*) FROM life_metrics WHERE type = 'formula' AND NOT check_in) AS formulas,
      (SELECT COUNT(*) FROM life_metric_inputs) AS formula_inputs,
      (SELECT COUNT(*) FROM life_metrics WHERE cardinality(planned_days) > 0) AS planned,
      (SELECT COUNT(*) FROM life_metrics WHERE habit) AS habits,
      (SELECT COUNT(*) FROM life_metrics WHERE target IS NOT NULL) AS targets,
      (SELECT COUNT(*) FROM life_goals WHERE user_id = 1) AS goals,
      (SELECT COUNT(*) FROM life_dashboards WHERE user_id = 1) AS dashboards,
      (SELECT COUNT(*) FROM life_dashboard_widgets) AS widgets,
      (SELECT COUNT(*) FROM life_areas WHERE score_weight <> 1) + (SELECT COUNT(*) FROM life_metrics WHERE score_weight <> 1) AS weighted,
      (SELECT COUNT(*) FROM life_eras WHERE user_id = 1 AND area_id IS NOT NULL AND state IS NOT NULL) AS state_spans,
      (SELECT COUNT(*) FROM life_events WHERE user_id = 1) AS life_events,
      (SELECT COUNT(*) FROM life_events WHERE user_id = 1 AND impact < 0) AS misfortunes,
      (SELECT COUNT(*) FROM life_year_outlooks WHERE user_id = 1) AS outlooks,
      (SELECT COUNT(*) FROM life_metric_values WHERE marker IS NOT NULL) AS markers`);
    expect(Number(counts.entries)).toBeGreaterThan(5000);
    expect(Number(counts.follows)).toBeGreaterThan(0);
    expect(Number(counts.areas)).toBe(11);
    expect(Number(counts.life_values)).toBeGreaterThan(1000);
    expect(Number(counts.choices)).toBeGreaterThan(0);
    expect(Number(counts.texts)).toBeGreaterThan(0);
    // Slice 4: ratings follow scale presets, Happiness succeeds an older one, and a metric ends
    expect(Number(counts.scales)).toBeGreaterThan(0);
    expect(Number(counts.scaled)).toBeGreaterThan(10);
    expect(Number(counts.successors)).toBe(1);
    expect(Number(counts.ended)).toBe(1);
    // Slice 6: the example's five logs hold items, wishes among them, with choices and amounts
    expect(Number(counts.logs)).toBe(5);
    expect(Number(counts.items)).toBeGreaterThan(100);
    expect(Number(counts.wishes)).toBeGreaterThan(5);
    expect(Number(counts.item_choices)).toBeGreaterThan(0);
    expect(Number(counts.item_numbers)).toBeGreaterThan(0);
    // Slice 8: a counter of entries tagged friends, and an entry about a trip
    expect(Number(counts.counters)).toBe(1);
    expect(Number(counts.item_notes)).toBe(1);
    // Slice 9: the example's eight formulas with what each reads (weight and body fat read by four, savings twice), and slice 14's Months together, reading no metric
    expect(Number(counts.formulas)).toBe(9);
    expect(Number(counts.formula_inputs)).toBe(20);
    // Slice 12: the workout program's three planned metrics, a daily habit, Happiness's target and four goals
    expect(Number(counts.planned)).toBe(3);
    expect(Number(counts.habits)).toBe(1);
    expect(Number(counts.targets)).toBe(1);
    expect(Number(counts.goals)).toBe(4);
    // Slice 13: Life and Happiness weighed, and the Overview and Money dashboards with every widget
    expect(Number(counts.weighted)).toBe(2);
    expect(Number(counts.dashboards)).toBe(2);
    expect(Number(counts.widgets)).toBe(11);
    // Slice 14: the jobs and relationships as state spans, and thirteen of the journal’s moments as life events, three of them hard
    expect(Number(counts.state_spans)).toBe(5);
    expect(Number(counts.life_events)).toBe(13);
    // Slice 14b: last year's and this year's outlooks, and markers typed beside three months' values
    expect(Number(counts.outlooks)).toBe(6);
    expect(Number(counts.markers)).toBe(3);
    expect(Number(counts.misfortunes)).toBe(3);
  }, SEED_TIMEOUT_MS + 60_000);
});

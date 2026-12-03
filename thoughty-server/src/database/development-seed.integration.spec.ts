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
      (SELECT COUNT(*) FROM life_metrics WHERE ends_on IS NOT NULL AND archived_at IS NULL) AS ended`);
    expect(Number(counts.entries)).toBeGreaterThan(5000);
    expect(Number(counts.follows)).toBeGreaterThan(0);
    expect(Number(counts.areas)).toBe(8);
    expect(Number(counts.life_values)).toBeGreaterThan(1000);
    expect(Number(counts.choices)).toBeGreaterThan(0);
    expect(Number(counts.texts)).toBeGreaterThan(0);
    // Slice 4: ratings follow scale presets, Happiness succeeds an older one, and a metric ends
    expect(Number(counts.scales)).toBeGreaterThan(0);
    expect(Number(counts.scaled)).toBeGreaterThan(10);
    expect(Number(counts.successors)).toBe(1);
    expect(Number(counts.ended)).toBe(1);
  }, SEED_TIMEOUT_MS + 60_000);
});

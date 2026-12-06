import type { DataSource } from 'typeorm';
import {
  createPostgresTestDatabase,
  describePostgres,
  POSTGRES_SETUP_TIMEOUT_MS,
  type PostgresTestDatabase,
} from '@/database/postgres-test-database.test-helpers';
import { RefreshToken } from '@/database/entities';
import { AccountPurgeService } from './account-purge.service';

const DAY_MS = 24 * 60 * 60 * 1000;

interface UserReference {
  table: string;
  column: string;
  deleteRule: string;
}

describePostgres('PostgreSQL account purge', () => {
  let database: PostgresTestDatabase;
  let dataSource: DataSource;
  let removeStoredFiles: jest.Mock;
  let service: AccountPurgeService;
  const now = new Date('2026-10-23T12:00:00Z');

  beforeAll(async () => {
    database = await createPostgresTestDatabase();
    dataSource = database.dataSource;
  }, POSTGRES_SETUP_TIMEOUT_MS);
  afterAll(async () => { await database?.drop(); });

  beforeEach(async () => {
    await dataSource.query('TRUNCATE users RESTART IDENTITY CASCADE');
    removeStoredFiles = jest.fn().mockResolvedValue([]);
    delete process.env.ACCOUNT_PURGE_AFTER_DAYS;
    service = new AccountPurgeService(dataSource, { removeStoredFiles } as never);
  });

  /** Every foreign key column that points at users, as the migrations left the schema. */
  const userReferences = (): Promise<UserReference[]> => dataSource.query(`
    SELECT c.conrelid::regclass::text AS "table", a.attname AS "column", c.confdeltype AS "deleteRule"
    FROM pg_constraint c
    JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = ANY (c.conkey)
    WHERE c.contype = 'f' AND c.confrelid = 'users'::regclass
    ORDER BY 1, 2
  `);

  const createUser = async (name: string, deletedAt: Date | null): Promise<number> => {
    const [row] = await dataSource.query(
      'INSERT INTO users (username, email, deleted_at) VALUES ($1, $2, $3) RETURNING id',
      [name, `${name}@example.com`, deletedAt],
    );
    return row.id;
  };

  /** Gives the writer a row in every table that holds user data, and returns their public entry. */
  const fillAccount = async (userId: number): Promise<{ entryId: number; requestId: number }> => {
    const one = async (sql: string, params: unknown[]) => (await dataSource.query(sql, params))[0]?.id as number;
    const diaryId = await one("INSERT INTO diaries (user_id, name, is_default, goal_type, goal_target) VALUES ($1, $2, true, 'words_per_day', 300) RETURNING id", [userId, 'Journal']);
    const entryId = await one(
      `INSERT INTO entries (user_id, diary_id, date, content, visibility) VALUES ($1, $2, '2026-01-02', 'Private thoughts', 'public') RETURNING id`,
      [userId, diaryId],
    );
    await dataSource.query(
      `INSERT INTO entries (user_id, diary_id, date, content, deleted_at) VALUES ($1, $2, '2026-01-03', 'Binned', NOW())`,
      [userId, diaryId],
    );
    await dataSource.query(`INSERT INTO entry_revisions (entry_id, user_id, content, date) VALUES ($1, $2, 'Older', '2026-01-02')`, [entryId, userId]);
    await dataSource.query(
      `INSERT INTO attachments (user_id, entry_id, original_filename, stored_filename, mimetype, size, poster_filename, poster_size)
       VALUES ($1, $2, 'a.jpg', $3, 'image/jpeg', 1, NULL, NULL), ($1, NULL, 'b.m4a', $4, 'audio/mp4', 1, NULL, NULL),
              ($1, $2, 'c.mp4', $5, 'video/mp4', 1, $6, 1)`,
      [userId, entryId, `${userId}-linked.jpg`, `${userId}-unlinked.m4a`, `${userId}-video.mp4`, `${userId}-poster.jpg`],
    );
    await dataSource.query(`INSERT INTO settings (user_id, key, value) VALUES ($1, 'openRouterApiKey', 'encrypted')`, [userId]);
    await dataSource.query(`INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES ($1, $2, NOW())`, [userId, `${userId}`.padStart(64, '0')]);
    await dataSource.query(`INSERT INTO ai_chat_histories (user_id, entry_id, messages) VALUES ($1, $2, '[]')`, [userId, entryId]);
    await dataSource.query(`INSERT INTO ai_usage_events (user_id, credential_source, model) VALUES ($1, 'server', 'm')`, [userId]);
    await dataSource.query(`INSERT INTO cloud_sync_jobs (user_id, provider) VALUES ($1, 'dropbox')`, [userId]);
    const bookVersionId = await one(
      `INSERT INTO book_versions (user_id, diary_id, scope_key, version_number, title, format, filename, content_type, content, manifest, chapter_count, entry_count, added_entry_count)
       VALUES ($1, $2, 'all', 1, 'Book', 'md', 'book.md', 'text/markdown', 'x'::bytea, '{}', 0, 0, 0) RETURNING id`,
      [userId, diaryId],
    );
    await dataSource.query(
      `INSERT INTO share_links (user_id, entry_id, book_version_id, token_hash, expires_at)
       VALUES ($1, $2, NULL, $4, NOW() + INTERVAL '7 days'), ($1, NULL, $3, $5, NOW() + INTERVAL '7 days')`,
      [userId, entryId, bookVersionId, `${userId}`.padStart(64, 'a'), `${userId}`.padStart(64, 'b')],
    );
    await dataSource.query(`INSERT INTO memoir_programs (user_id, diary_id, delivery_weekday, next_delivery_at) VALUES ($1, $2, 1, NOW())`, [userId, diaryId]);
    await dataSource.query(`INSERT INTO memoir_answers (user_id, question_id, entry_id) VALUES ($1, 'q1', $2)`, [userId, entryId]);
    await dataSource.query(`INSERT INTO memoir_photo_answers (user_id, entry_id) VALUES ($1, $2)`, [userId, entryId]);
    await dataSource.query(
      `INSERT INTO year_review_moods (user_id, diary_id, year, months, summary, analyzed_entries) VALUES ($1, $2, 2026, '[]', 'Calm', 1)`,
      [userId, diaryId],
    );
    await dataSource.query(
      `INSERT INTO weekly_reflections (user_id, diary_id, week_start, week_end, themes, summary, question, analyzed_entries)
       VALUES ($1, $2, '2026-11-15', '2026-11-21', '["garden"]', 'Calm', 'What next?', 1)`,
      [userId, diaryId],
    );
    await dataSource.query(`INSERT INTO saved_searches (user_id, name, diary_id, filters) VALUES ($1, 'Family', $2, '{}')`, [userId, diaryId]);
    await dataSource.query(`INSERT INTO life_eras (user_id, name, start_date) VALUES ($1, 'University', '2010-09-01')`, [userId]);
    // Life ERP (ADR 0029): an area with a sub-area, a metric following a scale preset and a value, gone with the account
    const lifeAreaId = await one(`INSERT INTO life_areas (user_id, name) VALUES ($1, 'Health') RETURNING id`, [userId]);
    const subAreaId = await one(`INSERT INTO life_sub_areas (area_id, name) VALUES ($1, 'Sleep') RETURNING id`, [lifeAreaId]);
    const scaleId = await one(`INSERT INTO life_scales (user_id, name, min_value, max_value) VALUES ($1, 'Quality', 1, 5) RETURNING id`, [userId]);
    const metricId = await one(
      `INSERT INTO life_metrics (area_id, sub_area_id, name, type, frequency, min_value, max_value, scale_id) VALUES ($1, $2, 'Rest', 'rating', 'month', 1, 5, $3) RETURNING id`,
      [lifeAreaId, subAreaId, scaleId],
    );
    await dataSource.query(`INSERT INTO life_metric_values (metric_id, period_start, number_value) VALUES ($1, '2026-01-01', 4)`, [metricId]);
    // A log with a field and an item filling it (slice 6)
    const logId = await one(`INSERT INTO life_logs (area_id, name) VALUES ($1, 'Trips') RETURNING id`, [lifeAreaId]);
    const fieldId = await one(`INSERT INTO life_log_fields (log_id, name, type) VALUES ($1, 'Country', 'text') RETURNING id`, [logId]);
    const itemId = await one(`INSERT INTO life_log_items (log_id, title, occurred_on) VALUES ($1, 'Lisbon', '2026-05-10') RETURNING id`, [logId]);
    await dataSource.query(`INSERT INTO life_log_item_values (item_id, field_id, text_value) VALUES ($1, $2, 'Portugal')`, [itemId, fieldId]);
    // A metric fed by the log in another area, and a daily one rolling up (slice 10)
    const otherAreaId = await one(`INSERT INTO life_areas (user_id, name) VALUES ($1, 'Finances') RETURNING id`, [userId]);
    await dataSource.query(`INSERT INTO life_metrics (area_id, name, type, frequency, log_id) VALUES ($1, 'Trips', 'log', 'year', $2)`, [otherAreaId, logId]);
    await dataSource.query(`INSERT INTO life_metrics (area_id, name, type, frequency, rollup) VALUES ($1, 'Steps', 'number', 'day', 'sum')`, [otherAreaId]);
    // A note on a value and the check-in reminder (slice 7)
    await dataSource.query(`INSERT INTO life_entry_links (entry_id, metric_id, period_start) VALUES ($1, $2, '2026-01-01')`, [entryId, metricId]);
    await dataSource.query(
      `INSERT INTO life_check_in_reminders (user_id, enabled, push, delivery_hour, time_zone, next_send_at) VALUES ($1, TRUE, TRUE, 19, 'Europe/Paris', NOW())`,
      [userId],
    );
    // An entry about a log item, a counter and a check-in's reflection (slice 8)
    await dataSource.query('INSERT INTO life_entry_links (entry_id, log_item_id) VALUES ($1, $2)', [entryId, itemId]);
    await dataSource.query(`INSERT INTO life_metrics (area_id, name, type, frequency, min_value, counter_tags) VALUES ($1, 'Runs', 'counter', 'month', 0, '{run}')`, [lifeAreaId]);
    await dataSource.query(`INSERT INTO life_check_in_reflections (user_id, entry_id, day) VALUES ($1, $2, '2026-12-06')`, [userId, entryId]);
    // A formula with the metric it reads (slice 9)
    const formulaId = await one(`INSERT INTO life_metrics (area_id, name, type, frequency, formula) VALUES ($1, 'Rest x2', 'formula', 'month', $2) RETURNING id`, [lifeAreaId, `{${metricId}} * 2`]);
    await dataSource.query('INSERT INTO life_metric_inputs (metric_id, input_metric_id) VALUES ($1, $2)', [formulaId, metricId]);
    await dataSource.query(`INSERT INTO life_eras (user_id, name, start_date, area_id, state) VALUES ($1, 'With Sam', '2018-05-01', $2, 'In a relationship')`, [userId, lifeAreaId]);
    await dataSource.query('INSERT INTO life_events (user_id, entry_id, area_id, impact) VALUES ($1, $2, $3, 2)', [userId, entryId, lifeAreaId]);
    await dataSource.query(`INSERT INTO life_year_outlooks (user_id, year, area_id, hope, intention) VALUES ($1, 2026, NULL, 7, 'Slow down'), ($1, 2026, $2, 6, NULL)`, [userId, lifeAreaId]);
    await dataSource.query(
      `INSERT INTO calendar_events (user_id, uid, summary, all_day, start_date, end_date) VALUES ($1, 'trip@example', 'Trip', TRUE, '2026-01-02', '2026-01-03')`,
      [userId],
    );
    await dataSource.query(`INSERT INTO composer_drafts (user_id, content) VALUES ($1, 'Half a thought')`, [userId]);
    await dataSource.query(
      `INSERT INTO on_this_day_emails (user_id, enabled, delivery_hour, time_zone, diary_id, next_send_at) VALUES ($1, TRUE, 8, 'Europe/Paris', $2, NOW())`,
      [userId, diaryId],
    );
    await dataSource.query(
      `INSERT INTO monthly_recap_emails (user_id, enabled, delivery_hour, time_zone, diary_id, next_send_at) VALUES ($1, TRUE, 8, 'Europe/Paris', $2, NOW())`,
      [userId, diaryId],
    );
    await dataSource.query(
      `INSERT INTO writing_reminder_emails (user_id, enabled, delivery_hour, time_zone, diary_id, next_send_at) VALUES ($1, TRUE, 20, 'Europe/Paris', $2, NOW())`,
      [userId, diaryId],
    );
    await dataSource.query(
      `INSERT INTO year_review_emails (user_id, enabled, delivery_hour, time_zone, diary_id, next_send_at) VALUES ($1, TRUE, 9, 'Europe/Paris', $2, NOW())`,
      [userId, diaryId],
    );
    await dataSource.query(
      `INSERT INTO diary_writing_reminders (diary_id, user_id, delivery_hour, time_zone, next_send_at) VALUES ($1, $2, 7, 'Europe/Paris', NOW())`,
      [diaryId, userId],
    );
    const sealedId = await one(
      `INSERT INTO entries (user_id, diary_id, date, content, sealed_until) VALUES ($1, $2, '2026-01-04', '', NOW() + INTERVAL '1 year') RETURNING id`,
      [userId, diaryId],
    );
    await dataSource.query(
      `INSERT INTO time_capsules (entry_id, user_id, opens_on, open_hour, time_zone, open_at, sealed_content)
       VALUES ($1, $2, CURRENT_DATE + 365, 9, 'Europe/Paris', NOW() + INTERVAL '1 year', 'Dear future me')`,
      [sealedId, userId],
    );
    const personId = await one(`INSERT INTO people (user_id, name) VALUES ($1, 'Marie') RETURNING id`, [userId]);
    await dataSource.query(`INSERT INTO person_handles (user_id, handle, person_id) VALUES ($1, 'marie', $2)`, [userId, personId]);
    await dataSource.query(`INSERT INTO entry_people (entry_id, person_id) VALUES ($1, $2)`, [entryId, personId]);
    const requestId = await one(`INSERT INTO feature_requests (user_id, title, details) VALUES ($1, 'Idea', 'Details') RETURNING id`, [userId]);
    return { entryId, requestId };
  };

  /** Rows that still point at the user through any foreign key to users. */
  const remainingRows = async (userId: number): Promise<Record<string, number>> => {
    const remaining: Record<string, number> = {};
    for (const { table, column } of await userReferences()) {
      const [{ count }] = await dataSource.query(`SELECT COUNT(*)::int AS count FROM ${table} WHERE "${column}" = $1`, [userId]);
      if (count > 0) remaining[`${table}.${column}`] = count;
    }
    return remaining;
  };

  it('has every foreign key to users delete on cascade, but those that keep moderation and admin records anonymous', async () => {
    const references = await userReferences();

    expect(references.length).toBeGreaterThanOrEqual(20);
    // A purged reporter's report and a purged admin's decisions stay, without them (`SET NULL`)
    expect(references.filter((reference) => reference.deleteRule !== 'c')).toEqual([
      // A purged admin's changes in the Admin area stay logged, and the settings they changed stay set
      expect.objectContaining({ table: 'admin_actions', column: 'admin_id', deleteRule: 'n' }),
      expect.objectContaining({ table: 'app_settings', column: 'updated_by', deleteRule: 'n' }),
      // Who sent an invite to a shared diary, who wrote an entry left in one and who edited an entry (ADR 0026): the
      // invite, the entry and its history stay, without them
      expect.objectContaining({ table: 'diary_members', column: 'invited_by', deleteRule: 'n' }),
      expect.objectContaining({ table: 'entries', column: 'former_author_id', deleteRule: 'n' }),
      expect.objectContaining({ table: 'entry_reports', column: 'reporter_id', deleteRule: 'n' }),
      expect.objectContaining({ table: 'entry_revisions', column: 'edited_by', deleteRule: 'n' }),
      expect.objectContaining({ table: 'moderation_actions', column: 'admin_id', deleteRule: 'n' }),
    ]);
  });

  it('purges an account past its grace period with all its data, files, and its marks on other writers', async () => {
    const goneId = await createUser('gone', new Date(now.getTime() - 31 * DAY_MS));
    const friendId = await createUser('friend', null);
    const gone = await fillAccount(goneId);
    const friend = await fillAccount(friendId);

    await dataSource.query('INSERT INTO user_follows (follower_id, followed_id) VALUES ($1, $2), ($2, $1)', [goneId, friendId]);
    const [{ id: goneComment }] = await dataSource.query(
      `INSERT INTO entry_comments (entry_id, user_id, content) VALUES ($1, $2, 'From gone') RETURNING id`,
      [friend.entryId, goneId],
    );
    const [{ id: friendComment }] = await dataSource.query(
      `INSERT INTO entry_comments (entry_id, user_id, content) VALUES ($1, $2, 'On gone') RETURNING id`,
      [gone.entryId, friendId],
    );
    await dataSource.query('INSERT INTO entry_likes (entry_id, user_id) VALUES ($1, $2), ($3, $4)', [friend.entryId, goneId, gone.entryId, friendId]);
    await dataSource.query('INSERT INTO comment_likes (comment_id, user_id) VALUES ($1, $2), ($3, $4)', [goneComment, friendId, friendComment, goneId]);
    await dataSource.query('INSERT INTO feature_request_votes (feature_request_id, user_id) VALUES ($1, $2), ($3, $4)', [
      friend.requestId, goneId, gone.requestId, friendId,
    ]);

    await expect(service.purgeExpired(now)).resolves.toEqual({ purgedUserIds: [goneId], failedUserIds: [] });

    expect(removeStoredFiles).toHaveBeenCalledTimes(1);
    expect([...removeStoredFiles.mock.calls[0][0]].sort()).toEqual([
      `${goneId}-linked.jpg`,
      `${goneId}-poster.jpg`,
      `${goneId}-unlinked.m4a`,
      `${goneId}-video.mp4`,
    ]);
    expect(await dataSource.query('SELECT id FROM users WHERE id = $1', [goneId])).toEqual([]);
    expect(await remainingRows(goneId)).toEqual({});
    // Life ERP's sub-areas, metrics, values, logs and their items went with the writer's areas; the friend's stay
    const [lifeLeft] = await dataSource.query(
      `SELECT (SELECT COUNT(*) FROM life_sub_areas)::int AS "subAreas", (SELECT COUNT(*) FROM life_metrics)::int AS metrics,
              (SELECT COUNT(*) FROM life_metric_values)::int AS "values", (SELECT COUNT(*) FROM life_logs)::int AS logs,
              (SELECT COUNT(*) FROM life_log_fields)::int AS fields, (SELECT COUNT(*) FROM life_log_items)::int AS items,
              (SELECT COUNT(*) FROM life_log_item_values)::int AS "itemValues", (SELECT COUNT(*) FROM life_entry_links)::int AS notes,
              (SELECT COUNT(*) FROM life_check_in_reflections)::int AS reflections, (SELECT COUNT(*) FROM life_metric_inputs)::int AS inputs,
              (SELECT COUNT(*) FROM life_events)::int AS events, (SELECT COUNT(*) FROM life_eras WHERE state IS NOT NULL)::int AS "stateSpans",
              (SELECT COUNT(*) FROM life_year_outlooks)::int AS outlooks`,
    );
    expect(lifeLeft).toEqual({ subAreas: 1, metrics: 5, values: 1, logs: 1, fields: 1, items: 1, itemValues: 1, notes: 2, reflections: 1, inputs: 1, events: 1, stateSpans: 1, outlooks: 2 });

    // Nothing of the writer is left behind on what others own: their comment and the friend's
    // comment on the writer's entry, likes both ways, and votes on the writer's feature request.
    expect(await dataSource.query('SELECT content FROM entry_comments')).toEqual([]);
    expect(await dataSource.query('SELECT user_id FROM entry_likes')).toEqual([]);
    expect(await dataSource.query('SELECT user_id FROM comment_likes')).toEqual([]);
    expect(await dataSource.query('SELECT feature_request_id AS "requestId" FROM feature_request_votes')).toEqual([]);
    expect(await dataSource.query('SELECT follower_id FROM user_follows')).toEqual([]);
    expect(await dataSource.query('SELECT id FROM feature_requests')).toEqual([{ id: friend.requestId }]);

    // The friend's own account is untouched.
    expect(await remainingRows(friendId)).toEqual(expect.objectContaining({
      'entries.user_id': 3,
      'time_capsules.user_id': 1,
      'attachments.user_id': 3,
      'settings.user_id': 1,
      'share_links.user_id': 2,
      'feature_requests.user_id': 1,
    }));
  });

  it('keeps live accounts and accounts still inside the grace period', async () => {
    const liveId = await createUser('live', null);
    const recentId = await createUser('recent', new Date(now.getTime() - 29 * DAY_MS));
    await fillAccount(liveId);
    await fillAccount(recentId);

    await expect(service.purgeExpired(now)).resolves.toEqual({ purgedUserIds: [], failedUserIds: [] });

    expect(removeStoredFiles).not.toHaveBeenCalled();
    expect((await dataSource.query('SELECT id FROM users ORDER BY id')).map((row: { id: number }) => row.id)).toEqual([liveId, recentId]);
    expect(await remainingRows(recentId)).toEqual(expect.objectContaining({ 'entries.user_id': 3, 'time_capsules.user_id': 1 }));
  });

  it('removes the sessions past their expiry, of every account, and keeps the ones still usable', async () => {
    const writerId = await createUser('writer', null);
    const otherId = await createUser('other', null);
    const sessions = dataSource.getRepository(RefreshToken);
    const session = (userId: number, hash: string, expiresAt: Date) => sessions.save({ userId, tokenHash: hash.padEnd(64, '0'), expiresAt });
    await session(writerId, 'a', new Date(now.getTime() - DAY_MS));
    await session(writerId, 'b', new Date(now.getTime() + 6 * DAY_MS));
    await session(otherId, 'c', new Date(now.getTime() - 1000));
    await session(otherId, 'd', new Date(now.getTime() + 1000));

    await expect(service.purgeExpiredSessions(now)).resolves.toBe(2);

    const left = await dataSource.query('SELECT user_id, token_hash FROM refresh_tokens ORDER BY token_hash');
    expect(left.map((row: { token_hash: string }) => row.token_hash[0])).toEqual(['b', 'd']);
    await expect(service.purgeExpiredSessions(now)).resolves.toBe(0);
    expect((await dataSource.query('SELECT id FROM users ORDER BY id')).map((row: { id: number }) => row.id)).toEqual([writerId, otherId]);
  });

  it('uses the configured grace period', async () => {
    process.env.ACCOUNT_PURGE_AFTER_DAYS = '7';
    service = new AccountPurgeService(dataSource, { removeStoredFiles } as never);
    const weekOldId = await createUser('week-old', new Date(now.getTime() - 8 * DAY_MS));

    await expect(service.purgeExpired(now)).resolves.toEqual({ purgedUserIds: [weekOldId], failedUserIds: [] });
  });
});

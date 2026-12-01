import type { DataSource } from 'typeorm';
import { assertMayShare } from '@/common/entry-audience';
import { featureFlagsWith } from '@/common/feature-flags/feature-flags.test-helpers';
import {
  CommentLike,
  Entry,
  EntryComment,
  EntryLike,
  EntryReport,
  NotificationRead,
  SavedEntry,
  Setting,
  UserFollow,
} from '@/database/entities';
import {
  createPostgresTestDatabase,
  describePostgres,
  POSTGRES_SETUP_TIMEOUT_MS,
  type PostgresTestDatabase,
} from '@/database/postgres-test-database.test-helpers';
import { EntrySearchService } from '../entries/entry-search.service';
import { assertMayPublish } from '../entries/entry-publishing';
import { CommentPolicyService } from '../social/comment-policy.service';
import { CommentsService } from '../social/comments.service';
import { LikesService } from '../social/likes.service';
import { NotificationsService } from '../social/notifications.service';
import { PublicFeedService } from '../social/public-feed.service';
import { SavedEntriesService } from '../social/saved-entries.service';
import { AdminModerationService } from './admin-moderation.service';
import { collectModerationForDownload } from './moderation-download';
import { ModerationQueueService } from './moderation-queue.service';
import { ReportsService } from './reports.service';
import { modelDefaultsWith } from '@/modules/ai/ai-model-defaults.test-helpers';

/**
 * Reporting and moderating on PostgreSQL. Alice shares a public entry and one with Bob alone; Bob, Carol and Dave
 * read the public one; the admin decides. The AI provider is never reached: `fetch` answers as OpenRouter would.
 */
describePostgres('Reporting and moderating shared entries on PostgreSQL', () => {
  let database: PostgresTestDatabase;
  let dataSource: DataSource;
  let reports: ReportsService;
  let reportsWithoutAi: ReportsService;
  let queue: ModerationQueueService;
  let admin: AdminModerationService;
  let feed: PublicFeedService;
  let comments: CommentsService;
  let notifications: NotificationsService;
  const ids = { alice: 0, bob: 0, carol: 0, dave: 0, owner: 0 };
  let publicEntry = 0;
  let selectedEntry = 0;
  let privateEntry = 0;
  let quietEntry = 0;
  const originalFetch = globalThis.fetch;
  const originalKey = process.env.OPENROUTER_API_KEY;

  const query = (sql: string, parameters: unknown[] = []) => dataSource.query(sql, parameters);
  const code = (expected: string) => expect.objectContaining({ response: expect.objectContaining({ code: expected }) });
  const feedIds = async (userId: number) =>
    (await feed.getFeed(userId, { scope: 'community' })).entries.map((entry) => entry.id);
  const addEntry = async (diary: number, content: string, visibility: string) => {
    const [{ id }] = await query(
      `INSERT INTO entries (user_id, diary_id, date, content, visibility) VALUES ($1, $2, '2026-11-20', $3, $4) RETURNING id`,
      [ids.alice, diary, content, visibility],
    );
    return id as number;
  };
  const moderationNotices = async (userId: number) =>
    (await notifications.list(userId)).notifications.filter((item) => item.type === 'moderation');
  const answerAs = (content: string) => {
    globalThis.fetch = jest.fn(async () =>
      Response.json({ choices: [{ message: { content } }], usage: { prompt_tokens: 10, completion_tokens: 5 } }),
    ) as never;
  };

  beforeAll(async () => {
    database = await createPostgresTestDatabase();
    dataSource = database.dataSource;
    for (const name of Object.keys(ids) as (keyof typeof ids)[]) {
      [{ id: ids[name] }] = await query(
        `INSERT INTO users (username, email, auth_provider, is_admin) VALUES ($1, $2, 'local', $3) RETURNING id`,
        [name, `${name}@example.com`, name === 'owner'],
      );
    }
    const [{ id: diary }] = await query(
      `INSERT INTO diaries (user_id, name, is_default) VALUES ($1, 'Thoughts', true) RETURNING id`,
      [ids.alice],
    );
    const [{ id: quietDiary }] = await query(
      `INSERT INTO diaries (user_id, name, ai_mode) VALUES ($1, 'No AI', 'off') RETURNING id`,
      [ids.alice],
    );
    publicEntry = await addEntry(diary, 'Meet me at the square and bring something heavy', 'public');
    selectedEntry = await addEntry(diary, 'For Bob only', 'selected');
    privateEntry = await addEntry(diary, 'Mine alone', 'private');
    quietEntry = await addEntry(quietDiary, 'Out loud, without AI', 'public');
    await query(`INSERT INTO user_follows (follower_id, followed_id, status) VALUES ($1, $2, 'approved')`, [ids.bob, ids.alice]);
    await query('INSERT INTO entry_readers (entry_id, reader_id) VALUES ($1, $2)', [selectedEntry, ids.bob]);

    const entries = dataSource.getRepository(Entry);
    const reportRepository = dataSource.getRepository(EntryReport);
    process.env.OPENROUTER_API_KEY = 'sk-or-v1-shared';
    reports = new ReportsService(entries, reportRepository, featureFlagsWith());
    reportsWithoutAi = new ReportsService(entries, reportRepository, featureFlagsWith({ ai: false }));
    queue = new ModerationQueueService(dataSource, featureFlagsWith(), modelDefaultsWith());
    admin = new AdminModerationService(dataSource);
    const commentRepository = dataSource.getRepository(EntryComment);
    const followRepository = dataSource.getRepository(UserFollow);
    const likes = new LikesService(
      dataSource.getRepository(EntryLike),
      dataSource.getRepository(CommentLike),
      commentRepository,
      entries,
    );
    comments = new CommentsService(
      commentRepository,
      entries,
      likes,
      new CommentPolicyService(dataSource.getRepository(Setting), followRepository),
    );
    feed = new PublicFeedService(
      entries,
      followRepository,
      commentRepository,
      likes,
      new SavedEntriesService(dataSource.getRepository(SavedEntry), entries),
      new EntrySearchService(entries),
    );
    notifications = new NotificationsService(dataSource.getRepository(NotificationRead));
  }, POSTGRES_SETUP_TIMEOUT_MS);

  afterAll(async () => {
    globalThis.fetch = originalFetch;
    if (originalKey === undefined) delete process.env.OPENROUTER_API_KEY;
    else process.env.OPENROUTER_API_KEY = originalKey;
    await database?.drop();
  });

  it('lets a reader report an entry they may read, once, and never their own or one they cannot read', async () => {
    await expect(reports.report(ids.bob, publicEntry, { reason: 'violence', note: 'It names a place' })).resolves.toEqual(
      expect.objectContaining({ entryId: publicEntry, reason: 'violence' }),
    );
    await expect(reports.report(ids.bob, publicEntry, { reason: 'hate' })).rejects.toEqual(code('REPORT_ALREADY_SENT'));
    await expect(reports.report(ids.alice, publicEntry, { reason: 'spam' })).rejects.toEqual(code('REPORT_OWN_ENTRY'));
    await expect(reports.report(ids.carol, privateEntry, { reason: 'spam' })).rejects.toEqual(code('ENTRY_NOT_FOUND'));
    // Shared with selected people: Bob reads it, Carol does not
    await expect(reports.report(ids.carol, selectedEntry, { reason: 'spam' })).rejects.toEqual(code('ENTRY_NOT_FOUND'));
    await reports.report(ids.bob, selectedEntry, { reason: 'harassment' });
    await reportsWithoutAi.report(ids.carol, publicEntry, { reason: 'violence' });
    await reports.report(ids.dave, publicEntry, { reason: 'hate' });
    await reports.report(ids.carol, quietEntry, { reason: 'spam' });

    const rows = (await query(
      `SELECT entry_id, reporter_id, reason, note, ai_status FROM entry_reports ORDER BY id`,
    )) as { entry_id: number; reporter_id: number; reason: string; note: string | null; ai_status: string }[];
    expect(rows).toEqual([
      { entry_id: publicEntry, reporter_id: ids.bob, reason: 'violence', note: 'It names a place', ai_status: 'pending' },
      { entry_id: selectedEntry, reporter_id: ids.bob, reason: 'harassment', note: null, ai_status: 'pending' },
      // With the `ai` flag off, a report queues unchecked
      { entry_id: publicEntry, reporter_id: ids.carol, reason: 'violence', note: null, ai_status: 'not_checked' },
      { entry_id: publicEntry, reporter_id: ids.dave, reason: 'hate', note: null, ai_status: 'pending' },
      { entry_id: quietEntry, reporter_id: ids.carol, reason: 'spam', note: null, ai_status: 'pending' },
    ]);
  });

  it('pre-checks the queue with the shared key, sending the entry alone, and skips a diary with AI off', async () => {
    answerAs('{"severity": "high", "rationale": "A call to violence at a named place."}');

    await expect(queue.precheckPending()).resolves.toBe(4);

    const fetchMock = globalThis.fetch as unknown as jest.Mock;
    expect(fetchMock).toHaveBeenCalledTimes(3);
    const bodies = fetchMock.mock.calls.map(([, init]) => String((init as RequestInit).body));
    const headers = fetchMock.mock.calls.map(([, init]) => (init as RequestInit).headers as Record<string, string>);
    expect(headers.every((header) => header.Authorization === 'Bearer sk-or-v1-shared')).toBe(true);
    // Never who reported, their note, or the writer's name
    for (const body of bodies) {
      for (const secret of ['bob', 'dave', 'alice', 'It names a place']) expect(body).not.toContain(secret);
    }
    expect(bodies[0]).toContain('Meet me at the square');
    const checked = (await query(
      `SELECT entry_id, ai_status, ai_severity, ai_rationale, ai_model FROM entry_reports ORDER BY id`,
    )) as { entry_id: number; ai_status: string; ai_severity: string | null; ai_model: string | null }[];
    expect(checked.map((row) => [row.entry_id, row.ai_status, row.ai_severity])).toEqual([
      [publicEntry, 'checked', 'high'],
      [selectedEntry, 'checked', 'high'],
      [publicEntry, 'not_checked', null],
      [publicEntry, 'checked', 'high'],
      [quietEntry, 'not_checked', null],
    ]);
    expect(checked[0].ai_model).toBe('openai/gpt-4o-mini');
    await expect(queue.precheckPending()).resolves.toBe(0);
  });

  it('queues a report unchecked when the provider fails or answers something else', async () => {
    const [{ id }] = await query(
      `INSERT INTO entry_reports (entry_id, reporter_id, reason) VALUES ($1, $2, 'other') RETURNING id`,
      [quietEntry, ids.dave],
    );
    await query(`UPDATE entries SET diary_ai_off = false WHERE id = $1`, [quietEntry]);
    answerAs('I would rather not say.');

    await queue.precheckPending();

    expect(await query(`SELECT ai_status, ai_severity FROM entry_reports WHERE id = $1`, [id])).toEqual([
      { ai_status: 'not_checked', ai_severity: null },
    ]);
    await query(`UPDATE entries SET diary_ai_off = true WHERE id = $1`, [quietEntry]);
  });

  it('lists the open cases most severe first, with the reasons, the reporter count and the AI result, never who', async () => {
    const { cases } = await admin.listOpen();

    expect(cases.map((item) => item.entry.id)).toEqual([publicEntry, selectedEntry, quietEntry]);
    const [first] = cases;
    expect(first.reporterCount).toBe(3);
    expect(first.severity).toBe('high');
    expect(first.reasons).toEqual([
      { reason: 'violence', count: 2 },
      { reason: 'hate', count: 1 },
    ]);
    expect(first.notes).toEqual(['It names a place']);
    expect(first.entry.writer).toEqual({ id: ids.alice, username: 'alice', sharingSuspendedUntil: null, sharingBanned: false });
    expect(first.aiResults).toEqual(
      expect.arrayContaining([
        { reason: 'violence', subject: 'entry', status: 'checked', severity: 'high', rationale: 'A call to violence at a named place.' },
        { reason: 'violence', subject: 'entry', status: 'not_checked', severity: null, rationale: null },
      ]),
    );
    expect(JSON.stringify(cases)).not.toMatch(/"(bob|carol|dave)"/);
    // Nothing the pre-check read: unranked by it, so between medium and low
    expect(cases[2]).toEqual(expect.objectContaining({ severity: null, reporterCount: 2 }));
  });

  it('dismisses a case without telling the writer, and logs it', async () => {
    await expect(admin.decide(ids.owner, quietEntry, { outcome: 'dismiss', hide: 'hidden' })).rejects.toEqual(
      code('MODERATION_ACTION_REQUIRED'),
    );
    await expect(admin.decide(ids.owner, quietEntry, { outcome: 'dismiss' })).resolves.toEqual({
      entryId: quietEntry,
      outcome: 'dismiss',
      resolvedReports: 2,
      actions: ['dismiss'],
    });
    await expect(admin.decide(ids.owner, quietEntry, { outcome: 'dismiss' })).rejects.toEqual(
      code('MODERATION_CASE_NOT_FOUND'),
    );
    expect(await moderationNotices(ids.alice)).toEqual([]);
    expect(await query(`SELECT admin_id, writer_id, action FROM moderation_actions`)).toEqual([
      { admin_id: ids.owner, writer_id: ids.alice, action: 'dismiss' },
    ]);
    expect(await feedIds(ids.carol)).toContain(quietEntry);
  });

  it('asks the writer to make an entry private by a deadline, then hides it once the deadline passes still shared', async () => {
    const past = new Date(Date.now() - 60_000).toISOString();
    await expect(admin.decide(ids.owner, publicEntry, { outcome: 'uphold', privateBy: past })).rejects.toEqual(
      code('MODERATION_DATE_IN_PAST'),
    );
    await expect(admin.decide(ids.owner, publicEntry, { outcome: 'uphold' })).rejects.toEqual(
      code('MODERATION_ACTION_REQUIRED'),
    );
    const deadline = new Date(Date.now() + 3 * 86_400_000);
    const decided = await admin.decide(ids.owner, publicEntry, { outcome: 'uphold', privateBy: deadline.toISOString() });
    expect(decided).toEqual(expect.objectContaining({ resolvedReports: 3, actions: ['request_private'] }));

    const [notice] = await moderationNotices(ids.alice);
    // The most given reason, the deadline, and no one behind it
    expect(notice).toEqual(
      expect.objectContaining({
        type: 'moderation',
        actor: null,
        entry: expect.objectContaining({ id: publicEntry }),
        moderation: { action: 'request_private', reason: 'violence', deadline: deadline.toISOString(), until: null },
      }),
    );
    // Bob's follow, and the request
    await expect(notifications.countUnread(ids.alice)).resolves.toBe(2);

    // Before the deadline nothing changes; after it, an entry still shared is hidden for its writer to see why
    await expect(queue.hideOverdue(new Date())).resolves.toEqual({ settled: 0, hidden: 0 });
    expect(await feedIds(ids.bob)).toContain(publicEntry);
    await query(`UPDATE moderation_actions SET deadline = now() - interval '1 minute' WHERE action = 'request_private'`);
    await expect(queue.hideOverdue(new Date())).resolves.toEqual({ settled: 1, hidden: 1 });
    await expect(queue.hideOverdue(new Date())).resolves.toEqual({ settled: 0, hidden: 0 });
    expect(await query(`SELECT moderation_status FROM entries WHERE id = $1`, [publicEntry])).toEqual([
      { moderation_status: 'hidden' },
    ]);
    expect(await feedIds(ids.bob)).not.toContain(publicEntry);
    expect((await moderationNotices(ids.alice)).map((item) => item.moderation?.action)).toEqual([
      'auto_hide',
      'request_private',
    ]);
  });

  it('only settles a deadline the writer met by making the entry private', async () => {
    await reports.report(ids.bob, quietEntry, { reason: 'spam' });
    await admin.decide(ids.owner, quietEntry, {
      outcome: 'uphold',
      reason: 'spam',
      privateBy: new Date(Date.now() + 86_400_000).toISOString(),
    });
    await query(`UPDATE entries SET visibility = 'private' WHERE id = $1`, [quietEntry]);
    await query(
      `UPDATE moderation_actions SET deadline = now() - interval '1 minute' WHERE action = 'request_private' AND settled_at IS NULL`,
    );

    await expect(queue.hideOverdue(new Date())).resolves.toEqual({ settled: 1, hidden: 0 });
    expect(await query(`SELECT moderation_status FROM entries WHERE id = $1`, [quietEntry])).toEqual([
      { moderation_status: 'visible' },
    ]);
  });

  it('suspends the writer from sharing until a date: their shared entries leave the feed, and they may not publish or comment', async () => {
    const until = new Date(Date.now() + 30 * 86_400_000);
    await expect(
      admin.decide(ids.owner, selectedEntry, { outcome: 'uphold', suspendUntil: until.toISOString(), ban: true }),
    ).rejects.toEqual(code('MODERATION_ACTION_REQUIRED'));
    await admin.decide(ids.owner, selectedEntry, { outcome: 'uphold', hide: 'removed', suspendUntil: until.toISOString() });

    expect(await query(`SELECT moderation_status FROM entries WHERE id = $1`, [selectedEntry])).toEqual([
      { moderation_status: 'removed' },
    ]);
    const [{ id: another }] = await query(
      `INSERT INTO entries (user_id, diary_id, date, content, visibility)
       SELECT user_id, diary_id, date, 'Still out there', 'public' FROM entries WHERE id = $1 RETURNING id`,
      [privateEntry],
    );
    expect(await feedIds(ids.bob)).not.toContain(another);
    const check = { featureFlags: featureFlagsWith(), runner: dataSource, userId: ids.alice };
    await expect(assertMayPublish(check, 'public', 'private')).rejects.toEqual(code('SHARING_RESTRICTED'));
    await expect(assertMayPublish(check, 'private', 'public')).resolves.toBeUndefined();
    const [{ id: bobsDiary }] = await query(`INSERT INTO diaries (user_id, name) VALUES ($1, 'Bob') RETURNING id`, [ids.bob]);
    const [{ id: bobsEntry }] = await query(
      `INSERT INTO entries (user_id, diary_id, date, content, visibility) VALUES ($1, $2, '2026-11-21', 'Bob out loud', 'public') RETURNING id`,
      [ids.bob, bobsDiary],
    );
    await expect(comments.create(ids.alice, bobsEntry, 'Replying')).rejects.toEqual(code('SHARING_RESTRICTED'));
    await expect(comments.create(ids.carol, bobsEntry, 'Replying')).resolves.toEqual(expect.objectContaining({ content: 'Replying' }));
    // Other writers are untouched
    await expect(assertMayShare(dataSource, ids.bob)).resolves.toBeUndefined();
    expect((await moderationNotices(ids.alice)).map((item) => item.moderation?.action)).toContain('suspend');

    // Once the suspension is over, everything comes back
    await query(`UPDATE users SET sharing_suspended_until = now() - interval '1 minute' WHERE id = $1`, [ids.alice]);
    expect(await feedIds(ids.bob)).toContain(another);
    await expect(assertMayPublish(check, 'public', 'private')).resolves.toBeUndefined();
  });

  it('bans the writer from sharing for good, and the data download tells them everything but who reported', async () => {
    const [{ id: loud }] = await query(
      `INSERT INTO entries (user_id, diary_id, date, content, visibility)
       SELECT user_id, diary_id, date, 'Louder still', 'public' FROM entries WHERE id = $1 RETURNING id`,
      [privateEntry],
    );
    await reports.report(ids.carol, loud, { reason: 'hate', note: 'Carol here, I know her' });
    await admin.decide(ids.owner, loud, { outcome: 'uphold', ban: true });

    await expect(assertMayShare(dataSource, ids.alice)).rejects.toEqual(code('SHARING_RESTRICTED'));
    expect(await feedIds(ids.carol)).not.toContain(loud);
    const download = await collectModerationForDownload(dataSource, ids.alice);
    expect(download.sharingBannedAt).toEqual(expect.any(Date));
    expect(download.decisions.map((decision) => (decision as { action: string }).action)).toEqual([
      'dismiss',
      'request_private',
      'auto_hide',
      'request_private',
      'remove_entry',
      'suspend',
      'ban',
    ]);
    expect(JSON.stringify(download)).not.toContain('Carol here');
    expect(JSON.stringify(download.reportsAboutMyEntries)).not.toMatch(/reporter|note/);
    const carols = await collectModerationForDownload(dataSource, ids.carol);
    expect(carols.reportsSent).toEqual(
      expect.arrayContaining([expect.objectContaining({ entryId: loud, note: 'Carol here, I know her' })]),
    );
  });

  it('keeps the reports once a reporter’s account is purged, without them, and drops the log with the writer', async () => {
    const [{ count: daves }] = await query(`SELECT COUNT(*)::int AS count FROM entry_reports WHERE reporter_id = $1`, [
      ids.dave,
    ]);
    expect(daves).toBeGreaterThan(0);
    await query(`DELETE FROM users WHERE id = $1`, [ids.dave]);
    expect(await query(`SELECT COUNT(*)::int AS count FROM entry_reports WHERE reporter_id IS NULL`)).toEqual([
      { count: daves },
    ]);
    await query(`DELETE FROM users WHERE id = $1`, [ids.alice]);
    expect(await query(`SELECT COUNT(*)::int AS count FROM moderation_actions`)).toEqual([{ count: 0 }]);
    expect(await query(`SELECT COUNT(*)::int AS count FROM entry_reports`)).toEqual([{ count: 0 }]);
  });
});

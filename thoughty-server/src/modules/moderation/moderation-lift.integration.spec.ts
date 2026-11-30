import type { DataSource } from 'typeorm';
import { assertMayShare } from '@/common/entry-audience';
import { CommentLike, Entry, EntryComment, EntryLike, NotificationRead, SavedEntry, UserFollow } from '@/database/entities';
import {
  createPostgresTestDatabase,
  describePostgres,
  POSTGRES_SETUP_TIMEOUT_MS,
  type PostgresTestDatabase,
} from '@/database/postgres-test-database.test-helpers';
import { EntrySearchService } from '../entries/entry-search.service';
import { LikesService } from '../social/likes.service';
import { NotificationsService } from '../social/notifications.service';
import { PublicFeedService } from '../social/public-feed.service';
import { SavedEntriesService } from '../social/saved-entries.service';
import { AdminModerationService } from './admin-moderation.service';
import { collectModerationForDownload } from './moderation-download';
import { RestrictedWritersService } from './restricted-writers.service';

/**
 * Lifting a suspension or a ban on PostgreSQL. Alice shares two public entries, Bob reads them; the admin hides one
 * and suspends Alice, then bans her, lifting each in turn.
 */
describePostgres('Lifting a suspension or a ban on PostgreSQL', () => {
  let database: PostgresTestDatabase;
  let dataSource: DataSource;
  let admin: AdminModerationService;
  let restricted: RestrictedWritersService;
  let feed: PublicFeedService;
  let notifications: NotificationsService;
  const ids = { alice: 0, bob: 0, owner: 0 };
  let shownEntry = 0;
  let hiddenEntry = 0;
  let diary = 0;

  const query = (sql: string, parameters: unknown[] = []) => dataSource.query(sql, parameters);
  const code = (expected: string) => expect.objectContaining({ response: expect.objectContaining({ code: expected }) });
  const feedIds = async () => (await feed.getFeed(ids.bob, { scope: 'community' })).entries.map((entry) => entry.id);
  const report = (entryId: number) =>
    query(`INSERT INTO entry_reports (entry_id, reporter_id, reason, ai_status) VALUES ($1, $2, 'violence', 'not_checked')`, [
      entryId,
      ids.bob,
    ]);

  beforeAll(async () => {
    database = await createPostgresTestDatabase();
    dataSource = database.dataSource;
    for (const name of Object.keys(ids) as (keyof typeof ids)[]) {
      [{ id: ids[name] }] = await query(
        `INSERT INTO users (username, email, auth_provider, is_admin) VALUES ($1, $2, 'local', $3) RETURNING id`,
        [name, `${name}@example.com`, name === 'owner'],
      );
    }
    [{ id: diary }] = await query(`INSERT INTO diaries (user_id, name, is_default) VALUES ($1, 'Thoughts', true) RETURNING id`, [
      ids.alice,
    ]);
    const addEntry = async (content: string) =>
      (
        await query(
          `INSERT INTO entries (user_id, diary_id, date, content, visibility) VALUES ($1, $2, '2026-11-20', $3, 'public') RETURNING id`,
          [ids.alice, diary, content],
        )
      )[0].id as number;
    shownEntry = await addEntry('A song lyric, out loud');
    hiddenEntry = await addEntry('Meet me at the square and bring something heavy');
    await query(`INSERT INTO user_follows (follower_id, followed_id, status) VALUES ($1, $2, 'approved')`, [ids.bob, ids.alice]);

    const entries = dataSource.getRepository(Entry);
    const commentRepository = dataSource.getRepository(EntryComment);
    const likes = new LikesService(dataSource.getRepository(EntryLike), dataSource.getRepository(CommentLike), commentRepository, entries);
    feed = new PublicFeedService(
      entries,
      dataSource.getRepository(UserFollow),
      commentRepository,
      likes,
      new SavedEntriesService(dataSource.getRepository(SavedEntry), entries),
      new EntrySearchService(entries),
    );
    notifications = new NotificationsService(dataSource.getRepository(NotificationRead));
    admin = new AdminModerationService(dataSource);
    restricted = new RestrictedWritersService(dataSource);
  }, POSTGRES_SETUP_TIMEOUT_MS);

  afterAll(async () => {
    await database?.drop();
  });

  it('answers 409 for a writer who may share and 404 for no such writer, logging nothing', async () => {
    await expect(restricted.lift(ids.owner, ids.alice, { note: 'Nothing to lift' })).rejects.toEqual(
      code('MODERATION_NOTHING_TO_LIFT'),
    );
    await expect(restricted.lift(ids.owner, 999_999, { note: 'Nobody' })).rejects.toEqual(code('MODERATION_WRITER_NOT_FOUND'));
    await expect(restricted.list()).resolves.toEqual({ writers: [] });
    expect(await query(`SELECT COUNT(*)::int AS count FROM moderation_actions`)).toEqual([{ count: 0 }]);
  });

  it('lifts a suspension: the shared entries are back in the feed at once, the hidden one stays hidden', async () => {
    await report(hiddenEntry);
    const until = new Date(Date.now() + 30 * 86_400_000);
    await admin.decide(ids.owner, hiddenEntry, { outcome: 'uphold', hide: 'hidden', suspendUntil: until.toISOString() });
    expect(await feedIds()).toEqual([]);

    const { writers } = await restricted.list();
    expect(writers).toEqual([
      {
        id: ids.alice,
        username: 'alice',
        sharingSuspendedUntil: until.toISOString(),
        sharingBannedAt: null,
        restrictionCase: {
          action: 'suspend',
          entryId: hiddenEntry,
          entryDate: '2026-11-20',
          entryTitle: null,
          reason: 'violence',
          decidedAt: expect.any(String),
        },
      },
    ]);

    const lifted = await restricted.lift(ids.owner, ids.alice, { note: 'Appeal by message upheld' });
    expect(lifted).toEqual({ writerId: ids.alice, lifted: ['suspension'], liftedAt: expect.any(String) });
    expect(await feedIds()).toEqual([shownEntry]);
    expect(await query(`SELECT moderation_status FROM entries WHERE id = $1`, [hiddenEntry])).toEqual([
      { moderation_status: 'hidden' },
    ]);
    await expect(assertMayShare(dataSource, ids.alice)).resolves.toBeUndefined();
    expect(
      await query(`SELECT admin_id, entry_id, reason, note, until FROM moderation_actions WHERE action = 'lift'`),
    ).toEqual([{ admin_id: ids.owner, entry_id: null, reason: null, note: 'Appeal by message upheld', until: null }]);
    expect(
      await query(`SELECT sharing_suspended_until, sharing_banned_at FROM users WHERE id = $1`, [ids.alice]),
    ).toEqual([{ sharing_suspended_until: null, sharing_banned_at: null }]);
    await expect(restricted.list()).resolves.toEqual({ writers: [] });

    // A second admin lifting the same writer finds nothing left to lift
    await expect(restricted.lift(ids.owner, ids.alice, { note: 'Again' })).rejects.toEqual(code('MODERATION_NOTHING_TO_LIFT'));
  });

  it('tells the writer in the bell that their sharing is restored, without who lifted it', async () => {
    const { notifications: notices } = await notifications.list(ids.alice);
    const [latest] = notices.filter((item) => item.type === 'moderation');
    expect(latest).toEqual(
      expect.objectContaining({
        actor: null,
        entry: null,
        moderation: { action: 'lift', reason: null, deadline: null, until: null },
      }),
    );
    expect(JSON.stringify(notices)).not.toContain('Appeal by message upheld');
  });

  it('lifts a ban that also outlived a suspension, and the data download shows the lift without the admin or the note', async () => {
    await report(shownEntry);
    await admin.decide(ids.owner, shownEntry, { outcome: 'uphold', ban: true });
    await query(`UPDATE users SET sharing_suspended_until = now() - interval '1 day' WHERE id = $1`, [ids.alice]);
    expect(await feedIds()).toEqual([]);
    expect((await restricted.list()).writers).toEqual([
      expect.objectContaining({
        id: ids.alice,
        sharingSuspendedUntil: null,
        sharingBannedAt: expect.any(String),
        restrictionCase: expect.objectContaining({ action: 'ban', entryId: shownEntry }),
      }),
    ]);

    await expect(restricted.lift(ids.owner, ids.alice, { note: 'Banned by mistake' })).resolves.toEqual(
      expect.objectContaining({ lifted: ['ban'] }),
    );
    expect(await feedIds()).toEqual([shownEntry]);

    const download = await collectModerationForDownload(dataSource, ids.alice);
    expect(download.sharingBannedAt).toBeNull();
    expect(download.sharingSuspendedUntil).toBeNull();
    const decisions = download.decisions as Record<string, unknown>[];
    expect(decisions.map((decision) => decision.action)).toEqual(['hide_entry', 'suspend', 'lift', 'ban', 'lift']);
    expect(decisions[2]).toEqual(expect.objectContaining({ action: 'lift', entryId: null, decidedAt: expect.any(Date) }));
    expect(JSON.stringify(download)).not.toMatch(/admin|Banned by mistake|Appeal by message/);
  });

  it('refuses a lift row without its note, and a note on any other action', async () => {
    await expect(
      query(`INSERT INTO moderation_actions (admin_id, writer_id, action) VALUES ($1, $2, 'lift')`, [ids.owner, ids.alice]),
    ).rejects.toThrow(/chk_moderation_actions_note/);
    await expect(
      query(`INSERT INTO moderation_actions (admin_id, writer_id, action, note) VALUES ($1, $2, 'ban', 'n')`, [ids.owner, ids.alice]),
    ).rejects.toThrow(/chk_moderation_actions_note/);
  });

  it('keeps the lifts with the writer until the writer goes, and its admin as null once the admin goes', async () => {
    await query(`DELETE FROM users WHERE id = $1`, [ids.owner]);
    expect(await query(`SELECT admin_id FROM moderation_actions WHERE action = 'lift'`)).toEqual([
      { admin_id: null },
      { admin_id: null },
    ]);
    await query(`DELETE FROM users WHERE id = $1`, [ids.alice]);
    expect(await query(`SELECT COUNT(*)::int AS count FROM moderation_actions`)).toEqual([{ count: 0 }]);
  });
});

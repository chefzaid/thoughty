import { appSettingsWith } from '@/common/app-settings/app-settings.test-helpers';
import type { DataSource } from 'typeorm';
import {
  CommentLike,
  Entry,
  EntryComment,
  EntryLike,
  NotificationRead,
  SavedEntry,
  Setting,
  TopicFollow,
  User,
  UserBlock,
  UserFollow,
  UserMute,
} from '@/database/entities';
import {
  createPostgresTestDatabase,
  describePostgres,
  POSTGRES_SETUP_TIMEOUT_MS,
  type PostgresTestDatabase,
} from '@/database/postgres-test-database.test-helpers';
import { EntrySearchService } from '../entries/entry-search.service';
import { ConversationsService } from '../messages/conversations.service';
import { RealtimeAudienceService } from '../realtime/realtime-audience.service';
import { CommentPolicyService } from '../social/comment-policy.service';
import { CommentsService } from '../social/comments.service';
import { FollowsService } from '../social/follows.service';
import { LikesService } from '../social/likes.service';
import { NotificationsService } from '../social/notifications.service';
import { PublicFeedService } from '../social/public-feed.service';
import { SavedEntriesService } from '../social/saved-entries.service';
import { TopicFollowsService } from '../social/topic-follows.service';
import { WriterControlsService } from '../social/writer-controls.service';
import { EntryAudienceService } from './entry-audience.service';

/**
 * One rule for who reads an entry shared with selected people, on PostgreSQL, through every place that reads it:
 * the feed and its permalink, comments, likes, notifications, the real-time audience and entries shared in
 * messages. Alice shares an entry with Bob one by one and with her Family list (Carol); Dave follows her but was
 * not chosen; Erin is named without following her.
 */
describePostgres('Entries shared with selected people on PostgreSQL', () => {
  let database: PostgresTestDatabase;
  let dataSource: DataSource;
  let feed: PublicFeedService;
  let comments: CommentsService;
  let likes: LikesService;
  let notifications: NotificationsService;
  let realtime: RealtimeAudienceService;
  let conversations: ConversationsService;
  let follows: FollowsService;
  let writerControls: WriterControlsService;
  let audiences: EntryAudienceService;
  const ids = { alice: 0, bob: 0, carol: 0, dave: 0, erin: 0 };
  let entryId = 0;
  let familyId = 0;

  const query = (sql: string, parameters: unknown[] = []) => dataSource.query(sql, parameters);
  const feedIds = async (userId: number, scope: 'community' | 'mine' = 'community') =>
    (await feed.getFeed(userId, { scope })).entries.map((entry) => entry.id);
  const permalink = async (userId: number) => (await feed.getFeed(userId, { entry: entryId })).entries;
  const readers = () => audiences.find(ids.alice, entryId).then((audience) => audience.readerIds);

  beforeAll(async () => {
    database = await createPostgresTestDatabase();
    dataSource = database.dataSource;
    for (const name of Object.keys(ids) as (keyof typeof ids)[]) {
      [{ id: ids[name] }] = await query(
        `INSERT INTO users (username, email, auth_provider) VALUES ($1, $2, 'local') RETURNING id`,
        [name, `${name}@example.com`],
      );
    }
    const [{ id: diary }] = await query(
      `INSERT INTO diaries (user_id, name, is_default) VALUES ($1, 'Thoughts', true) RETURNING id`,
      [ids.alice],
    );
    [{ id: entryId }] = await query(
      `INSERT INTO entries (user_id, diary_id, date, content, visibility)
       VALUES ($1, $2, '2026-11-20', 'For the family', 'selected') RETURNING id`,
      [ids.alice, diary],
    );
    // Bob, Carol and Dave follow Alice; she follows Bob and Dave back, so she may write to them
    await query(
      `INSERT INTO user_follows (follower_id, followed_id, status)
       VALUES ($1, $4, 'approved'), ($2, $4, 'approved'), ($3, $4, 'approved'), ($4, $1, 'approved'), ($4, $3, 'approved')`,
      [ids.bob, ids.carol, ids.dave, ids.alice],
    );
    [{ id: familyId }] = await query(`INSERT INTO reader_lists (user_id, name) VALUES ($1, 'Family') RETURNING id`, [
      ids.alice,
    ]);
    await query('INSERT INTO reader_list_members (list_id, member_id) VALUES ($1, $2)', [familyId, ids.carol]);
    await query('INSERT INTO entry_readers (entry_id, reader_id) VALUES ($1, $2), ($1, $3)', [
      entryId,
      ids.bob,
      ids.erin,
    ]);
    await query('INSERT INTO entry_reader_lists (entry_id, list_id) VALUES ($1, $2)', [entryId, familyId]);

    const entries = dataSource.getRepository(Entry);
    const commentRepository = dataSource.getRepository(EntryComment);
    const followRepository = dataSource.getRepository(UserFollow);
    likes = new LikesService(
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
    realtime = new RealtimeAudienceService(dataSource);
    conversations = new ConversationsService(dataSource, appSettingsWith());
    follows = new FollowsService(
      followRepository,
      entries,
      dataSource.getRepository(User),
      new TopicFollowsService(dataSource.getRepository(TopicFollow)),
    );
    writerControls = new WriterControlsService(
      dataSource,
      dataSource.getRepository(UserMute),
      dataSource.getRepository(UserBlock),
      entries,
      followRepository,
    );
    audiences = new EntryAudienceService(dataSource);
  }, POSTGRES_SETUP_TIMEOUT_MS);

  afterAll(async () => {
    await database?.drop();
  });

  it('shows the entry in the feed and at its permalink to its writer and the chosen followers only', async () => {
    expect(await feedIds(ids.bob)).toEqual([entryId]);
    expect(await feedIds(ids.carol)).toEqual([entryId]);
    expect(await feedIds(ids.dave)).toEqual([]);
    // Named, but not a follower: not a reader
    expect(await feedIds(ids.erin)).toEqual([]);
    expect(await feedIds(ids.alice, 'mine')).toEqual([entryId]);
    expect(await permalink(ids.carol)).toEqual([expect.objectContaining({ id: entryId, visibility: 'selected' })]);
    expect(await permalink(ids.dave)).toEqual([]);
    expect(await readers()).toEqual([ids.bob, ids.carol]);
  });

  it('lets only its readers comment and like, and answers everyone else as missing', async () => {
    const comment = await comments.create(ids.bob, entryId, 'Thank you');
    await likes.setEntryLike(ids.carol, entryId, true);
    await likes.setCommentLike(ids.carol, entryId, comment.id, true);
    expect((await comments.list(ids.carol, entryId)).comments).toHaveLength(1);
    for (const outsider of [ids.dave, ids.erin]) {
      await expect(comments.list(outsider, entryId)).rejects.toMatchObject({
        response: expect.objectContaining({ code: 'ENTRY_NOT_FOUND' }),
      });
      await expect(likes.setEntryLike(outsider, entryId, true)).rejects.toMatchObject({
        response: expect.objectContaining({ code: 'ENTRY_NOT_FOUND' }),
      });
    }
    const types = async (userId: number) => (await notifications.list(userId)).notifications.map((item) => item.type);
    expect(await types(ids.alice)).toEqual(expect.arrayContaining(['comment', 'entryLike']));
    expect(await types(ids.bob)).toContain('commentLike');
  });

  it('tells, in real time, only the followers it is shared with and the commenters who still read it', async () => {
    const connected = [ids.alice, ids.bob, ids.carol, ids.dave, ids.erin];
    expect((await realtime.followersOf(ids.alice, [entryId], connected)).sort()).toEqual([ids.bob, ids.carol].sort());
    expect((await realtime.entryAudience(entryId, connected)).sort()).toEqual([ids.alice, ids.bob].sort());
  });

  it('shares it in a message only with a writer it is shared with, who sees it there while they read it', async () => {
    const withDave = await conversations.open(ids.alice, ids.dave);
    await expect(conversations.send(ids.alice, withDave.id, 'Look', entryId)).rejects.toMatchObject({
      response: expect.objectContaining({ code: 'MESSAGE_ENTRY_NOT_SHARED' }),
    });
    const withBob = await conversations.open(ids.alice, ids.bob);
    await conversations.send(ids.alice, withBob.id, 'Look', entryId);
    const [shared] = (await conversations.thread(ids.bob, withBob.id)).messages;
    expect(shared).toEqual(expect.objectContaining({ entry: expect.objectContaining({ id: entryId }), entryUnavailable: false }));
  });

  it('takes a reader who unfollows away from everything at once, and following again gives nothing back', async () => {
    const withBob = await conversations.open(ids.alice, ids.bob);
    await follows.unfollow(ids.bob, ids.alice);
    // (Following needs an entry in the feed; Alice has none public, so the follow is stored as it would be)
    await query(`INSERT INTO user_follows (follower_id, followed_id, status) VALUES ($1, $2, 'approved')`, [
      ids.bob,
      ids.alice,
    ]);

    expect(await feedIds(ids.bob)).toEqual([]);
    await expect(comments.list(ids.bob, entryId)).rejects.toMatchObject({
      response: expect.objectContaining({ code: 'ENTRY_NOT_FOUND' }),
    });
    expect((await notifications.list(ids.bob)).notifications.map((item) => item.type)).not.toContain('commentLike');
    expect(await realtime.entryAudience(entryId, [ids.bob])).toEqual([]);
    const [shared] = (await conversations.thread(ids.bob, withBob.id)).messages;
    expect(shared).toEqual(expect.objectContaining({ entry: null, entryUnavailable: true }));
    expect(await readers()).toEqual([ids.carol]);
  });

  it('takes a blocked reader out of the entry and the lists, both ways', async () => {
    await writerControls.setBlocked(ids.carol, ids.alice, true);
    expect(await feedIds(ids.carol)).toEqual([]);
    expect(await query('SELECT member_id FROM reader_list_members WHERE list_id = $1', [familyId])).toEqual([]);
    await writerControls.setBlocked(ids.carol, ids.alice, false);
    expect(await readers()).toEqual([]);
  });

  it('keeps moderation and the archive in the rule, and a deleted list takes its readers away', async () => {
    await query(`INSERT INTO user_follows (follower_id, followed_id, status) VALUES ($1, $2, 'approved')`, [
      ids.carol,
      ids.alice,
    ]);
    await query('INSERT INTO reader_list_members (list_id, member_id) VALUES ($1, $2)', [familyId, ids.carol]);
    expect(await feedIds(ids.carol)).toEqual([entryId]);

    await query(`UPDATE entries SET moderation_status = 'hidden' WHERE id = $1`, [entryId]);
    expect(await feedIds(ids.carol)).toEqual([]);
    await query(`UPDATE entries SET moderation_status = 'visible', is_archived = true WHERE id = $1`, [entryId]);
    expect(await feedIds(ids.carol)).toEqual([]);
    await query('UPDATE entries SET is_archived = false WHERE id = $1', [entryId]);

    await query('DELETE FROM reader_lists WHERE id = $1', [familyId]);
    expect(await feedIds(ids.carol)).toEqual([]);
    expect(await query('SELECT * FROM entry_reader_lists WHERE entry_id = $1', [entryId])).toEqual([]);
  });

  it('stores what a save plans: the readers replaced, then cleared when the entry is made private', async () => {
    const plan = await audiences.plan(ids.alice, 'selected', { readerIds: [ids.dave, ids.dave], listIds: [] });
    await audiences.apply([entryId], plan);
    expect(await readers()).toEqual([ids.dave]);
    expect(await feedIds(ids.dave)).toEqual([entryId]);

    await audiences.apply([entryId], await audiences.plan(ids.alice, 'private', undefined, 'selected'));
    expect(await query('SELECT * FROM entry_readers WHERE entry_id = $1', [entryId])).toEqual([]);
  });
});

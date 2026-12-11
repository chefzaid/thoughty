import type { DataSource } from 'typeorm';
import {
  activityFor,
  entryChanged,
  entryPublished,
  notifyRealtime,
} from '@/common/realtime/realtime-events';
import {
  CommentLike,
  Entry,
  EntryComment,
  EntryLike,
  Setting,
  TopicFollow,
  User,
  UserFollow,
} from '@/database/entities';
import {
  createPostgresTestDatabase,
  describePostgres,
  POSTGRES_SETUP_TIMEOUT_MS,
  type PostgresTestDatabase,
} from '@/database/postgres-test-database.test-helpers';
import { announcePublished } from '../entries/entry-publishing';
import { CommentPolicyService } from '../social/comment-policy.service';
import { CommentsService } from '../social/comments.service';
import { FollowsService } from '../social/follows.service';
import { LikesService } from '../social/likes.service';
import { TopicFollowsService } from '../social/topic-follows.service';
import { startRealtimeOnPostgres, type RealtimeOnPostgres } from './realtime-postgres.test-helpers';
import type { OpenedSocket } from './realtime.test-helpers';

/**
 * Public entries in real time on PostgreSQL: a like, a comment or a follow written by the social services reaches
 * the sockets through `NOTIFY`, and each replica finds who an entry or an author concerns with one query over its
 * own sockets. Every push only says that something changed.
 */
describePostgres('Real-time public entries on PostgreSQL', () => {
  let database: PostgresTestDatabase;
  let dataSource: DataSource;
  let realtime: RealtimeOnPostgres;
  let likes: LikesService;
  let comments: CommentsService;
  let follows: FollowsService;
  /** alice writes in public; bob commented and follows her; carol follows her and muted her; dave asked to. */
  const ids = { alice: 0, bob: 0, carol: 0, dave: 0, erin: 0 };
  let entryId = 0;
  const opened: OpenedSocket[] = [];

  const query = (sql: string, parameters: unknown[] = []) => dataSource.query(sql, parameters);
  const socketOf = async (userId: number) => {
    const socket = await realtime.socketOf(userId);
    opened.push(socket);
    return socket;
  };
  const nextEvent = async (socket: OpenedSocket) => JSON.parse(await socket.next()) as unknown;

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
      `INSERT INTO entries (user_id, diary_id, date, content, visibility) VALUES ($1, $2, '2026-11-20', 'Out loud', 'public') RETURNING id`,
      [ids.alice, diary],
    );
    await query(`INSERT INTO entry_comments (entry_id, user_id, content) VALUES ($1, $2, 'Lovely')`, [
      entryId,
      ids.bob,
    ]);
    await query(
      `INSERT INTO user_follows (follower_id, followed_id, status)
       VALUES ($1, $4, 'approved'), ($2, $4, 'approved'), ($3, $4, 'pending')`,
      [ids.bob, ids.carol, ids.dave, ids.alice],
    );
    await query('INSERT INTO user_mutes (user_id, muted_id) VALUES ($1, $2)', [ids.carol, ids.alice]);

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
    follows = new FollowsService(
      followRepository,
      entries,
      dataSource.getRepository(User),
      new TopicFollowsService(dataSource.getRepository(TopicFollow)),
    );
    realtime = await startRealtimeOnPostgres(database);
  }, POSTGRES_SETUP_TIMEOUT_MS);

  afterEach(async () => {
    await Promise.all(
      opened.splice(0).map((socket) => {
        socket.socket.close();
        return socket.closed;
      }),
    );
    await realtime?.gateway.whenIdle();
  });

  afterAll(async () => {
    await realtime?.stop();
    await database?.drop();
    jest.restoreAllMocks();
  });

  it("tells the entry's writer and commenters about a like, and the writer's bell, never what changed", async () => {
    const alice = await socketOf(ids.alice);
    const bob = await socketOf(ids.bob);
    const erin = await socketOf(ids.erin);

    await likes.setEntryLike(ids.erin, entryId, true);

    const toAlice = [await nextEvent(alice), await nextEvent(alice)];
    expect(toAlice).toEqual(
      expect.arrayContaining([{ type: 'entry', entryId }, { type: 'activity' }]),
    );
    expect(await nextEvent(bob)).toEqual({ type: 'entry', entryId });
    // The liker did not comment: nothing for them
    expect(erin.messages).toEqual([]);
  });

  it('counts a new commenter among the readers told from then on', async () => {
    const alice = await socketOf(ids.alice);
    const erin = await socketOf(ids.erin);

    await comments.create(ids.erin, entryId, 'Agreed');
    expect(await nextEvent(erin)).toEqual({ type: 'entry', entryId });
    await expect(alice.next()).resolves.toBeDefined();
  });

  it('rings the bell of a writer someone asks to follow, inside the transaction that stores it', async () => {
    const alice = await socketOf(ids.alice);

    await follows.follow(ids.erin, ids.alice);

    expect(await nextEvent(alice)).toEqual({ type: 'activity' });
    await follows.unfollow(ids.erin, ids.alice);
    expect(await nextEvent(alice)).toEqual({ type: 'activity' });
  });

  it('tells only the approved followers who neither muted nor have a block with the author, once it commits', async () => {
    const bob = await socketOf(ids.bob);
    const carol = await socketOf(ids.carol);
    const dave = await socketOf(ids.dave);
    const erin = await socketOf(ids.erin);

    await expect(
      dataSource.transaction(async (manager) => {
        await notifyRealtime(manager, [entryPublished(ids.alice, [entryId])]);
        throw new Error('rolled back');
      }),
    ).rejects.toThrow('rolled back');
    // A barrier after it: had the rolled-back event been sent, it would have arrived before the second marker
    await notifyRealtime(dataSource, activityFor(ids.bob, ids.alice));
    expect(await nextEvent(bob)).toEqual({ type: 'activity' });
    await realtime.gateway.whenIdle();
    await notifyRealtime(dataSource, activityFor(ids.bob, ids.alice));
    expect(await nextEvent(bob)).toEqual({ type: 'activity' });

    await announcePublished(dataSource, ids.alice, [{ id: entryId, visibility: 'public' }]);

    // Not even who published
    expect(await nextEvent(bob)).toEqual({ type: 'feed' });
    expect(bob.messages).toHaveLength(3);
    for (const other of [carol, dave, erin]) expect(other.messages).toEqual([]);
  });

  it('stops telling a commenter blocked by the writer, and every commenter once the entry is private', async () => {
    const alice = await socketOf(ids.alice);
    const bob = await socketOf(ids.bob);
    const erin = await socketOf(ids.erin);
    await query('INSERT INTO user_blocks (blocker_id, blocked_id) VALUES ($1, $2)', [ids.alice, ids.bob]);

    await notifyRealtime(dataSource, [entryChanged(entryId)]);
    expect(await nextEvent(alice)).toEqual({ type: 'entry', entryId });
    expect(await nextEvent(erin)).toEqual({ type: 'entry', entryId });
    expect(bob.messages).toEqual([]);

    await query('UPDATE entries SET visibility = $2 WHERE id = $1', [entryId, 'private']);
    await notifyRealtime(dataSource, [entryChanged(entryId)]);
    expect(await nextEvent(alice)).toEqual({ type: 'entry', entryId });
    expect(erin.messages).toHaveLength(1);
    expect(bob.messages).toEqual([]);
  });
});

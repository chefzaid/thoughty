import type { DataSource } from 'typeorm';
import {
  createPostgresTestDatabase,
  describePostgres,
  POSTGRES_SETUP_TIMEOUT_MS,
  type PostgresTestDatabase,
} from '@/database/postgres-test-database.test-helpers';
import { CommentLike, Entry, EntryComment, EntryLike, SavedEntry, Setting, TopicFollow, User, UserFollow } from '@/database/entities';
import { EntrySearchService } from '@/modules/entries';
import { CommentPolicyService } from './comment-policy.service';
import { CommentsService } from './comments.service';
import { FeedParticipationService } from './feed-participation.service';
import { FollowsService } from './follows.service';
import { LeaderboardService } from './leaderboard.service';
import { LikesService } from './likes.service';
import { PublicFeedService } from './public-feed.service';
import { SavedEntriesService } from './saved-entries.service';
import { TopicFollowsService } from './topic-follows.service';

describePostgres('Share in the public feed on PostgreSQL', () => {
  let database: PostgresTestDatabase;
  let dataSource: DataSource;
  let participation: FeedParticipationService;
  let feed: PublicFeedService;
  let follows: FollowsService;
  let likes: LikesService;
  let comments: CommentsService;
  let leaderboard: LeaderboardService;
  const ids = { noor: 0, sam: 0 };
  const entries = { open: 0, binned: 0, chosen: 0, samOpen: 0 };
  let diary = 0;

  const insert = async (sql: string, parameters: unknown[]): Promise<number> =>
    (await dataSource.query(`${sql} RETURNING id`, parameters))[0].id;
  const visibility = async (id: number): Promise<string> =>
    (await dataSource.query('SELECT visibility FROM entries WHERE id = $1', [id]))[0].visibility;
  const inFeed = async (viewerId: number) => (await feed.getFeed(viewerId, { limit: 50 })).entries.map((entry) => entry.id);

  beforeAll(async () => {
    database = await createPostgresTestDatabase();
    dataSource = database.dataSource;
    for (const name of Object.keys(ids) as (keyof typeof ids)[]) {
      ids[name] = await insert(`INSERT INTO users (username, email, auth_provider) VALUES ($1, $2, 'local')`, [
        name,
        `${name}@example.com`,
      ]);
    }
    diary = await insert(`INSERT INTO diaries (user_id, name, is_default, visibility) VALUES ($1, 'Open', true, 'public')`, [
      ids.noor,
    ]);
    const samDiary = await insert('INSERT INTO diaries (user_id, name, is_default) VALUES ($1, $2, true)', [ids.sam, 'Mine']);
    const entry = (userId: number, diaryId: number, title: string, entryVisibility: string, deleted = false) =>
      insert(
        `INSERT INTO entries (user_id, diary_id, date, title, content, tags, visibility, deleted_at)
         VALUES ($1, $2, '2024-01-01', $3, 'Words', '{}', $4, $5)`,
        [userId, diaryId, title, entryVisibility, deleted ? new Date() : null],
      );
    entries.open = await entry(ids.noor, diary, 'Open letter', 'public');
    entries.binned = await entry(ids.noor, diary, 'In the bin', 'public', true);
    entries.chosen = await entry(ids.noor, diary, 'For sam', 'selected');
    entries.samOpen = await entry(ids.sam, samDiary, 'Sam writes', 'public');
    await dataSource.query(`INSERT INTO settings (user_id, key, value) VALUES ($1, 'defaultVisibility', 'public')`, [ids.noor]);

    const entryRepository = dataSource.getRepository(Entry);
    const commentRepository = dataSource.getRepository(EntryComment);
    const followRepository = dataSource.getRepository(UserFollow);
    likes = new LikesService(
      dataSource.getRepository(EntryLike),
      dataSource.getRepository(CommentLike),
      commentRepository,
      entryRepository,
    );
    comments = new CommentsService(
      commentRepository,
      entryRepository,
      likes,
      new CommentPolicyService(dataSource.getRepository(Setting), followRepository),
    );
    const saved = new SavedEntriesService(dataSource.getRepository(SavedEntry), entryRepository);
    feed = new PublicFeedService(entryRepository, followRepository, commentRepository, likes, saved, new EntrySearchService(entryRepository));
    follows = new FollowsService(
      followRepository,
      entryRepository,
      dataSource.getRepository(User),
      new TopicFollowsService(dataSource.getRepository(TopicFollow)),
    );
    leaderboard = new LeaderboardService(entryRepository);
    participation = new FeedParticipationService(dataSource.getRepository(User));

    // sam follows noor while noor shares in the feed, and noor chooses sam for one entry
    await follows.follow(ids.sam, ids.noor);
    await dataSource.query('INSERT INTO entry_readers (entry_id, reader_id) VALUES ($1, $2)', [entries.chosen, ids.sam]);
  }, POSTGRES_SETUP_TIMEOUT_MS);

  afterAll(async () => {
    await database?.drop();
  });

  it('is on for a new account, which shows in the feed and the leaderboard', async () => {
    await expect(participation.get(ids.noor)).resolves.toEqual({ enabled: true, madePrivate: 0 });
    expect(await inFeed(ids.sam)).toEqual(expect.arrayContaining([entries.open, entries.chosen]));
    const board = await leaderboard.getLeaderboard(ids.sam, 'all');
    expect(board.mostActiveAuthors.map((row) => row.author.id)).toContain(ids.noor);
  });

  it('turned off, makes every public entry private, the recycle bin too, with the diary and the default', async () => {
    await expect(participation.set(ids.noor, false)).resolves.toEqual({ enabled: false, madePrivate: 2 });

    expect(await visibility(entries.open)).toBe('private');
    expect(await visibility(entries.binned)).toBe('private');
    expect(await visibility(entries.chosen)).toBe('selected');
    expect(await visibility(entries.samOpen)).toBe('public');
    expect((await dataSource.query('SELECT visibility FROM diaries WHERE id = $1', [diary]))[0].visibility).toBe('private');
    expect(
      (await dataSource.query(`SELECT value FROM settings WHERE user_id = $1 AND key = 'defaultVisibility'`, [ids.noor]))[0]
        .value,
    ).toBe('private');
  });

  it('keeps a public entry of a writer out of the feed out of the feed and the leaderboard, whatever wrote it', async () => {
    // A public row written behind the API's back still never shows
    await dataSource.query(`UPDATE entries SET visibility = 'public' WHERE id = $1`, [entries.open]);

    const shown = await inFeed(ids.sam);
    expect(shown).not.toContain(entries.open);
    // An entry shared with selected people still reaches the people chosen
    expect(shown).toContain(entries.chosen);
    const board = await leaderboard.getLeaderboard(ids.sam, 'all');
    expect(board.mostActiveAuthors.map((row) => row.author.id)).not.toContain(ids.noor);
    await dataSource.query(`UPDATE entries SET visibility = 'private' WHERE id = $1`, [entries.open]);
  });

  it('still reads the feed, follows, likes and comments', async () => {
    expect(await inFeed(ids.noor)).toContain(entries.samOpen);
    await expect(follows.follow(ids.noor, ids.sam)).resolves.toMatchObject({ following: true });
    await expect(likes.setEntryLike(ids.noor, entries.samOpen, true)).resolves.toMatchObject({ liked: true });
    await expect(comments.create(ids.noor, entries.samOpen, 'Lovely')).resolves.toMatchObject({
      content: 'Lovely',
    });
  });

  it('turned back on, makes nothing public again', async () => {
    await expect(participation.set(ids.noor, true)).resolves.toEqual({ enabled: true, madePrivate: 0 });
    await expect(participation.get(ids.noor)).resolves.toEqual({ enabled: true, madePrivate: 0 });
    expect(await visibility(entries.open)).toBe('private');
    expect(await visibility(entries.binned)).toBe('private');
  });
});

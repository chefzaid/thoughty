import { appSettingsWith } from '@/common/app-settings/app-settings.test-helpers';
import type { DataSource } from 'typeorm';
import {
  createPostgresTestDatabase,
  describePostgres,
  POSTGRES_SETUP_TIMEOUT_MS,
  type PostgresTestDatabase,
} from '@/database/postgres-test-database.test-helpers';
import { Entry, TopicFollow, User, UserFollow } from '@/database/entities';
import { MessageRequests1791158400000 } from '@/database/migrations/1791158400000-message-requests';
import { FollowsService } from '../social/follows.service';
import { TopicFollowsService } from '../social/topic-follows.service';
import { groupTestKit } from './group-conversations.test-helpers';
import { MessageRequestsService } from './message-requests.service';

describePostgres('Message requests on PostgreSQL', () => {
  let database: PostgresTestDatabase;
  let dataSource: DataSource;
  let kit: ReturnType<typeof groupTestKit>;
  let requests: MessageRequestsService;
  let follows: FollowsService;
  const ids = { rosa: 0, sam: 0, tess: 0, uma: 0, vic: 0, wes: 0, xia: 0 };

  const code = (promise: Promise<unknown>) =>
    promise.then(
      () => 'allowed',
      (error: { response?: { code?: string } }) => error.response?.code,
    );
  const shares = async (userId: number) => {
    const [diary] = (await kit.query(
      'INSERT INTO diaries (user_id, name, is_default) VALUES ($1, $2, true) RETURNING id',
      [userId, 'Thoughts'],
    )) as { id: number }[];
    await kit.query(
      `INSERT INTO entries (user_id, diary_id, date, content, visibility) VALUES ($1, $2, '2026-11-01', 'Out loud', 'public')`,
      [userId, diary.id],
    );
  };
  const listed = async (userId: number) =>
    (await kit.conversations.list(userId)).conversations.map((conversation) => conversation.id);
  const waiting = async (userId: number) =>
    (await requests.list(userId)).conversations.map((conversation) => conversation.id);

  beforeAll(async () => {
    database = await createPostgresTestDatabase();
    dataSource = database.dataSource;
    kit = groupTestKit(dataSource);
    requests = new MessageRequestsService(dataSource, kit.conversations, appSettingsWith());
    follows = new FollowsService(
      dataSource.getRepository(UserFollow),
      dataSource.getRepository(Entry),
      dataSource.getRepository(User),
      new TopicFollowsService(dataSource.getRepository(TopicFollow)),
    );
    for (const name of Object.keys(ids) as (keyof typeof ids)[]) {
      ids[name] = await kit.writer(name);
    }
    // Rosa shares publicly and takes message requests; so do uma, vic and xia. Sam and tess share but take none
    for (const writer of [ids.rosa, ids.sam, ids.tess, ids.uma, ids.vic, ids.xia]) await shares(writer);
    for (const writer of [ids.rosa, ids.uma, ids.vic, ids.xia, ids.wes]) await requests.setSetting(writer, true);
  }, POSTGRES_SETUP_TIMEOUT_MS);

  afterAll(async () => {
    await database?.drop();
  });

  it('keeps the switch off for every account until turned on', async () => {
    await expect(requests.getSetting(ids.sam)).resolves.toEqual({ enabled: false });
    await expect(requests.getSetting(ids.rosa)).resolves.toEqual({ enabled: true });
  });

  it('sends one request, kept apart in the recipient’s Requests, counting no unread message and no notification', async () => {
    const request = await requests.writeTo(ids.sam, ids.rosa, 'Your river walk moved me');
    expect(request).toEqual(
      expect.objectContaining({
        request: { sentByMe: true },
        canWrite: false,
        lastMessage: expect.objectContaining({ body: 'Your river walk moved me', mine: true }),
      }),
    );
    expect(await listed(ids.sam)).toEqual([request.id]);

    expect(await listed(ids.rosa)).toEqual([]);
    expect(await waiting(ids.rosa)).toEqual([request.id]);
    const [forRosa] = (await requests.list(ids.rosa)).conversations;
    expect(forRosa).toEqual(expect.objectContaining({ request: { sentByMe: false }, canWrite: false, unreadCount: 0 }));
    await expect(kit.conversations.countUnread(ids.rosa)).resolves.toEqual({ unreadCount: 0 });
    expect(await kit.messageNotifications(ids.rosa)).toEqual([]);

    // Nothing more until it is accepted, by the request or in the conversation
    expect(await code(requests.writeTo(ids.sam, ids.rosa, 'Hello?'))).toBe('MESSAGE_REQUEST_PENDING');
    expect(await code(kit.conversations.send(ids.sam, request.id, 'Hello?'))).toBe('CONVERSATION_READ_ONLY');
    expect(await code(kit.conversations.send(ids.rosa, request.id, 'Hi'))).toBe('CONVERSATION_READ_ONLY');
    expect(await code(requests.accept(ids.sam, request.id))).toBe('MESSAGE_REQUEST_NOT_FOUND');

    const accepted = await requests.accept(ids.rosa, request.id);
    expect(accepted).toEqual(expect.objectContaining({ request: null, canWrite: true, unreadCount: 0 }));
    expect(await waiting(ids.rosa)).toEqual([]);
    expect(await listed(ids.rosa)).toEqual([request.id]);
    await kit.conversations.send(ids.rosa, request.id, 'Thank you!');
    await kit.conversations.send(ids.sam, request.id, 'Sunday?');
    expect(await kit.bodies(ids.rosa, request.id)).toEqual(['Your river walk moved me', 'Thank you!', 'Sunday?']);
    await expect(kit.conversations.countUnread(ids.rosa)).resolves.toEqual({ unreadCount: 1 });
  });

  it('answers a writer who takes no request, a deleted one or one blocked either way as missing', async () => {
    expect(await code(requests.writeTo(ids.sam, ids.tess, 'Hi'))).toBe('USER_NOT_FOUND');
    // Wes takes requests but shares nothing publicly, so no one can see him
    expect(await code(requests.writeTo(ids.sam, ids.wes, 'Hi'))).toBe('USER_NOT_FOUND');
    expect(await code(requests.writeTo(ids.sam, 999_999, 'Hi'))).toBe('USER_NOT_FOUND');
    expect(await code(requests.writeTo(ids.sam, ids.sam, 'Hi'))).toBe('SOCIAL_CANNOT_MESSAGE_SELF');

    await kit.block(ids.uma, ids.sam);
    expect(await code(requests.writeTo(ids.sam, ids.uma, 'Hi'))).toBe('USER_NOT_FOUND');
    await kit.query('DELETE FROM user_blocks WHERE blocker_id = $1', [ids.uma]);

    await kit.query('UPDATE users SET deleted_at = now() WHERE id = $1', [ids.xia]);
    expect(await code(requests.writeTo(ids.sam, ids.xia, 'Hi'))).toBe('USER_NOT_FOUND');
  });

  it('declines quietly: gone for the recipient, still waiting for the sender, who may not write again', async () => {
    const request = await requests.writeTo(ids.sam, ids.uma, 'Coffee?');
    await expect(requests.decline(ids.uma, request.id)).resolves.toEqual({ conversations: [] });

    expect(await waiting(ids.uma)).toEqual([]);
    expect(await listed(ids.uma)).toEqual([]);
    expect(await code(kit.conversations.thread(ids.uma, request.id))).toBe('CONVERSATION_NOT_FOUND');
    expect(await code(requests.accept(ids.uma, request.id))).toBe('MESSAGE_REQUEST_NOT_FOUND');
    // The sender is not told
    expect((await kit.conversations.thread(ids.sam, request.id)).conversation.request).toEqual({ sentByMe: true });
    expect(await code(requests.writeTo(ids.sam, ids.uma, 'Coffee??'))).toBe('MESSAGE_REQUEST_PENDING');

    // Until they follow each other: then it is an ordinary conversation, holding only what comes after
    await follows.follow(ids.sam, ids.uma);
    expect((await kit.conversations.thread(ids.sam, request.id)).conversation.canWrite).toBe(false);
    await follows.follow(ids.uma, ids.sam);
    const thread = await kit.conversations.thread(ids.sam, request.id);
    expect(thread.conversation).toEqual(expect.objectContaining({ request: null, canWrite: true }));
    await kit.conversations.send(ids.sam, request.id, 'Coffee, then?');
    expect(await kit.bodies(ids.uma, request.id)).toEqual(['Coffee, then?']);
  });

  it('turns a waiting request into an ordinary conversation once the two follow each other', async () => {
    const request = await requests.writeTo(ids.tess, ids.vic, 'Hello there');
    await follows.follow(ids.tess, ids.vic);
    await follows.follow(ids.vic, ids.tess);

    expect(await waiting(ids.vic)).toEqual([]);
    expect(await listed(ids.vic)).toEqual([request.id]);
    await expect(kit.conversations.countUnread(ids.vic)).resolves.toEqual({ unreadCount: 1 });
    // Following each other no more, it stays an ordinary conversation, read-only
    await follows.unfollow(ids.vic, ids.tess);
    expect((await kit.conversations.thread(ids.tess, request.id)).conversation).toEqual(
      expect.objectContaining({ request: null, canWrite: false }),
    );
    expect(await code(requests.writeTo(ids.tess, ids.vic, 'Hi again'))).toBe('CONVERSATION_READ_ONLY');
  });

  it('writes in the conversation of writers who follow each other, and writing back accepts a request', async () => {
    const opened = await requests.writeTo(ids.sam, ids.uma, 'Still on for coffee?');
    expect(opened).toEqual(expect.objectContaining({ request: null, canWrite: true }));
    expect(opened.lastMessage?.body).toBe('Still on for coffee?');

    const fromVic = await requests.writeTo(ids.vic, ids.rosa, 'A question about your book');
    const reply = await requests.writeTo(ids.rosa, ids.vic, 'Ask away');
    expect(reply).toEqual(expect.objectContaining({ id: fromVic.id, request: null, canWrite: true }));
    expect(await kit.bodies(ids.vic, fromVic.id)).toEqual(['A question about your book', 'Ask away']);
  });

  it('hides a request from a writer blocked either way and keeps the requests that wait once the switch is off', async () => {
    const request = await requests.writeTo(ids.tess, ids.uma, 'Hi Uma');
    await requests.setSetting(ids.uma, false);
    expect(await waiting(ids.uma)).toEqual([request.id]);

    await kit.block(ids.uma, ids.tess);
    expect(await waiting(ids.uma)).toEqual([]);
    expect(await code(requests.decline(ids.uma, request.id))).toBe('MESSAGE_REQUEST_NOT_FOUND');
  });

  it('drops the requests not accepted, and the columns, when the migration is reverted', async () => {
    const runner = dataSource.createQueryRunner();
    await runner.startTransaction();
    try {
      await new MessageRequests1791158400000().down(runner);
      const pair = async (left: number, right: number) =>
        (
          (await runner.query(
            `SELECT COUNT(*)::int AS count FROM conversations
              WHERE direct_low_id = LEAST($1::int, $2::int) AND direct_high_id = GREATEST($1::int, $2::int)`,
            [left, right],
          )) as { count: number }[]
        )[0].count;
      // Tess's request to uma still waited; sam's to rosa was accepted
      expect(await pair(ids.tess, ids.uma)).toBe(0);
      expect(await pair(ids.sam, ids.rosa)).toBe(1);
    } finally {
      await runner.rollbackTransaction();
      await runner.release();
    }
  });
});

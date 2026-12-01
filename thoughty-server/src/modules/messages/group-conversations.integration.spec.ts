import type { DataSource } from 'typeorm';
import {
  createPostgresTestDatabase,
  describePostgres,
  POSTGRES_SETUP_TIMEOUT_MS,
  type PostgresTestDatabase,
} from '@/database/postgres-test-database.test-helpers';
import { GroupConversations1791072000000 } from '@/database/migrations/1791072000000-group-conversations';
import { LEAVE_GROUPS_SQL } from './conversations.sql';
import { groupTestKit } from './group-conversations.test-helpers';

const GROUP_MEMBER_LIMIT = 20;

describePostgres('Group conversations on PostgreSQL', () => {
  let database: PostgresTestDatabase;
  let dataSource: DataSource;
  let kit: ReturnType<typeof groupTestKit>;
  const ids = { alice: 0, bob: 0, carol: 0, dan: 0, erin: 0 };

  beforeAll(async () => {
    database = await createPostgresTestDatabase();
    dataSource = database.dataSource;
    kit = groupTestKit(dataSource);
    for (const name of Object.keys(ids) as (keyof typeof ids)[]) {
      ids[name] = await kit.writer(name);
    }
    // Alice follows bob, carol and dan both ways; bob and carol do not follow each other; erin only follows alice
    await kit.followEachOther(ids.alice, ids.bob);
    await kit.followEachOther(ids.alice, ids.carol);
    await kit.followEachOther(ids.alice, ids.dan);
    await kit.query(
      `INSERT INTO user_follows (follower_id, followed_id, status) VALUES ($1, $2, 'approved')`,
      [ids.erin, ids.alice],
    );
  }, POSTGRES_SETUP_TIMEOUT_MS);

  afterAll(async () => {
    await database?.drop();
  });

  it('makes a group of the creator’s mutual followers, where every member writes without following the others', async () => {
    const group = await kit.groups.create(ids.alice, {
      memberIds: [ids.bob, ids.carol],
      name: 'Walkers',
      body: 'Sunday?',
    });
    expect(group).toEqual(
      expect.objectContaining({
        writer: null,
        canWrite: true,
        unreadCount: 0,
        lastMessage: expect.objectContaining({ body: 'Sunday?', mine: true }),
        group: {
          name: 'Walkers',
          creatorId: ids.alice,
          isCreator: true,
          canAddMembers: true,
          members: [
            { id: ids.bob, username: 'bob', avatarUrl: null },
            { id: ids.carol, username: 'carol', avatarUrl: null },
          ],
        },
      }),
    );

    // Bob does not follow carol, and still writes to the group; carol reads both, by who wrote them
    const [forBob] = (await kit.conversations.list(ids.bob)).conversations;
    expect(forBob).toEqual(expect.objectContaining({ id: group.id, unreadCount: 1 }));
    expect(forBob.group).toEqual(
      expect.objectContaining({ isCreator: false, canAddMembers: false, creatorId: ids.alice }),
    );
    await kit.conversations.send(ids.bob, group.id, 'Count me in');
    const thread = await kit.conversations.thread(ids.carol, group.id);
    expect(thread.messages.map((message) => [message.sender.username, message.body])).toEqual([
      ['alice', 'Sunday?'],
      ['bob', 'Count me in'],
    ]);
    await expect(kit.conversations.countUnread(ids.carol)).resolves.toEqual({ unreadCount: 2 });
    const [bell] = await kit.messageNotifications(ids.carol);
    expect(bell).toEqual(
      expect.objectContaining({
        actor: expect.objectContaining({ username: 'bob' }),
        conversation: {
          id: group.id,
          messageCount: 2,
          excerpt: 'Count me in',
          group: { name: 'Walkers', memberNames: ['alice', 'bob'] },
        },
      }),
    );
  });

  it('refuses a writer who does not follow the creator back, themselves, and nothing is made', async () => {
    const before = await kit.query('SELECT COUNT(*)::int AS count FROM conversations');
    await expect(
      kit.groups.create(ids.alice, { memberIds: [ids.bob, ids.erin], body: 'Hi' }),
    ).rejects.toMatchObject({ response: { code: 'USER_NOT_FOUND' } });
    await expect(
      kit.groups.create(ids.bob, { memberIds: [ids.alice, ids.carol], body: 'Hi' }),
    ).rejects.toMatchObject({ response: { code: 'USER_NOT_FOUND' } });
    await expect(kit.query('SELECT COUNT(*)::int AS count FROM conversations')).resolves.toEqual(
      before,
    );
  });

  it('lets only the creator add a mutual follower, who reads from then on, and rename the group', async () => {
    const [group] = (await kit.conversations.list(ids.alice)).conversations;
    await expect(kit.groups.addMember(ids.bob, group.id, ids.dan)).rejects.toMatchObject({
      response: { code: 'GROUP_CREATOR_ONLY' },
    });
    await expect(kit.groups.rename(ids.bob, group.id, 'Mine')).rejects.toMatchObject({
      response: { code: 'GROUP_CREATOR_ONLY' },
    });
    await expect(kit.groups.addMember(ids.alice, group.id, ids.erin)).rejects.toMatchObject({
      response: { code: 'USER_NOT_FOUND' },
    });

    await kit.groups.addMember(ids.alice, group.id, ids.dan);
    await kit.groups.addMember(ids.alice, group.id, ids.dan);
    await expect(kit.conversations.list(ids.dan)).resolves.toEqual({ conversations: [] });
    await expect(kit.bodies(ids.dan, group.id)).resolves.toEqual([]);
    await expect(kit.conversations.countUnread(ids.dan)).resolves.toEqual({ unreadCount: 0 });
    await kit.conversations.send(ids.carol, group.id, 'Welcome dan');
    await expect(kit.bodies(ids.dan, group.id)).resolves.toEqual(['Welcome dan']);
    await expect(kit.members(ids.dan, group.id)).resolves.toEqual(['alice', 'bob', 'carol']);

    const renamed = await kit.groups.rename(ids.alice, group.id, null);
    expect(renamed.group?.name).toBeNull();
    await expect(
      kit.conversations.open(ids.alice, ids.bob).then(({ id }) => kit.groups.rename(ids.alice, id, 'x')),
    ).rejects.toMatchObject({ response: { code: 'CONVERSATION_NOT_GROUP' } });
  });

  it(`holds ${GROUP_MEMBER_LIMIT} writers at most by default, the creator included`, async () => {
    const others: number[] = [];
    for (let index = 0; index < GROUP_MEMBER_LIMIT; index += 1) {
      const id = await kit.writer(`many${index}`);
      await kit.followEachOther(ids.alice, id);
      others.push(id);
    }
    const group = await kit.groups.create(ids.alice, {
      memberIds: others.slice(0, GROUP_MEMBER_LIMIT - 2),
      body: 'Big group',
    });
    expect(group.group?.canAddMembers).toBe(true);
    const full = await kit.groups.addMember(ids.alice, group.id, others[GROUP_MEMBER_LIMIT - 2]);
    expect(full.group?.canAddMembers).toBe(false);
    await expect(
      kit.groups.addMember(ids.alice, group.id, others[GROUP_MEMBER_LIMIT - 1]),
    ).rejects.toMatchObject({ status: 409, response: { code: 'GROUP_FULL' } });
  });

  it('applies a lowered limit to new members only, keeping every member a group already has', async () => {
    const group = await kit.groups.create(ids.alice, { memberIds: [ids.bob, ids.carol, ids.dan], body: 'Four of us' });
    const lowered = groupTestKit(dataSource, { groupMembers: 3 });
    const newcomer = await kit.writer('newcomer');
    await kit.followEachOther(ids.alice, newcomer);

    const kept = await lowered.conversations.thread(ids.alice, group.id);
    expect(kept.conversation.group?.members).toHaveLength(3);
    expect(kept.conversation.group?.canAddMembers).toBe(false);
    await expect(lowered.groups.addMember(ids.alice, group.id, newcomer)).rejects.toMatchObject({
      status: 409,
      response: { code: 'GROUP_FULL' },
    });
    await expect(
      lowered.groups.create(ids.alice, { memberIds: [ids.bob, ids.carol, ids.dan], body: 'Again' }),
    ).rejects.toMatchObject({ status: 409, response: { code: 'GROUP_FULL' } });
    // Everyone in it still writes
    await expect(lowered.conversations.send(ids.dan, group.id, 'Still here')).resolves.toBeDefined();
  });

  it('keeps the messages of a member who leaves for the others, and gives them nothing more', async () => {
    const group = await kit.groups.create(ids.alice, {
      memberIds: [ids.bob, ids.carol],
      body: 'Plan?',
    });
    await kit.conversations.send(ids.bob, group.id, 'I bring tea');
    await expect(kit.groups.leave(ids.bob, group.id)).resolves.toEqual(
      await kit.conversations.countUnread(ids.bob),
    );
    await kit.conversations.send(ids.carol, group.id, 'Thanks bob');

    await expect(kit.conversations.thread(ids.bob, group.id)).rejects.toMatchObject({
      status: 404,
    });
    expect(
      (await kit.conversations.list(ids.bob)).conversations.map((summary) => summary.id),
    ).not.toContain(group.id);
    expect(
      (await kit.messageNotifications(ids.bob)).map((notification) => notification.conversation?.id),
    ).not.toContain(group.id);
    const thread = await kit.conversations.thread(ids.carol, group.id);
    expect(thread.messages.map((message) => [message.sender.username, message.body])).toEqual([
      ['alice', 'Plan?'],
      ['bob', 'I bring tea'],
      ['carol', 'Thanks bob'],
    ]);
    expect(thread.conversation.group?.members.map((member) => member.username)).toEqual(['alice']);
  });

  it('goes on without anyone able to add members once the creator leaves, and is deleted when everyone left', async () => {
    const group = await kit.groups.create(ids.alice, {
      memberIds: [ids.bob, ids.carol],
      body: 'Bye soon',
    });
    await kit.groups.leave(ids.alice, group.id);
    const [forBob] = (await kit.conversations.list(ids.bob)).conversations.filter(
      (summary) => summary.id === group.id,
    );
    expect(forBob.group).toEqual(
      expect.objectContaining({ creatorId: null, isCreator: false, canAddMembers: false }),
    );
    await kit.conversations.send(ids.bob, group.id, 'Still here');
    await expect(kit.bodies(ids.carol, group.id)).resolves.toEqual(['Bye soon', 'Still here']);

    await kit.groups.leave(ids.bob, group.id);
    await kit.groups.leave(ids.carol, group.id);
    await expect(
      kit.query('SELECT id FROM conversations WHERE id = $1', [group.id]),
    ).resolves.toEqual([]);
    await expect(
      kit.query('SELECT id FROM messages WHERE conversation_id = $1', [group.id]),
    ).resolves.toEqual([]);
  });

  it('takes a deleted account out of its groups, its messages hidden, and deletes the groups left empty', async () => {
    const frank = await kit.writer('frank');
    const gina = await kit.writer('gina');
    await kit.followEachOther(frank, gina);
    await kit.followEachOther(frank, ids.dan);
    const shared = await kit.groups.create(frank, { memberIds: [gina, ids.dan], body: 'From frank' });
    await kit.conversations.send(ids.dan, shared.id, 'From dan');
    const alone = await kit.groups.create(frank, { memberIds: [gina, ids.dan], body: 'Solo' });
    await kit.groups.leave(gina, alone.id);
    await kit.groups.leave(ids.dan, alone.id);

    await kit.query('UPDATE users SET deleted_at = CURRENT_TIMESTAMP WHERE id = $1', [frank]);
    await kit.query(LEAVE_GROUPS_SQL, [frank]);

    await expect(kit.bodies(gina, shared.id)).resolves.toEqual(['From dan']);
    await expect(kit.members(gina, shared.id)).resolves.toEqual(['dan']);
    await expect(kit.query('SELECT id FROM conversations WHERE id = $1', [alone.id])).resolves.toEqual(
      [],
    );
  });

  it('adds and removes the group columns, leaving one-to-one conversations as they were', async () => {
    const queryRunner = dataSource.createQueryRunner();
    const migration = new GroupConversations1791072000000();
    const columns = () =>
      kit.query(
        `SELECT column_name FROM information_schema.columns
          WHERE (table_name = 'conversations' AND column_name IN ('is_group', 'name'))
             OR (table_name = 'conversation_members' AND column_name = 'is_creator')
          ORDER BY column_name`,
      );
    const direct = await kit.query('SELECT COUNT(*)::int AS count FROM conversations WHERE NOT is_group');
    await migration.down(queryRunner);
    await expect(columns()).resolves.toEqual([]);
    await migration.up(queryRunner);
    await expect(columns()).resolves.toEqual([
      { column_name: 'is_creator' },
      { column_name: 'is_group' },
      { column_name: 'name' },
    ]);
    await expect(kit.query('SELECT COUNT(*)::int AS count FROM conversations')).resolves.toEqual(
      direct,
    );
    await expect(
      kit.query(`INSERT INTO conversations (is_group, direct_low_id, direct_high_id) VALUES (true, $1, $2)`, [
        ids.alice,
        ids.bob,
      ]),
    ).rejects.toThrow(/chk_conversations_kind/);
    await queryRunner.release();
  });
});

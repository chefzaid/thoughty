import type { DataSource } from 'typeorm';
import {
  createPostgresTestDatabase,
  describePostgres,
  POSTGRES_SETUP_TIMEOUT_MS,
  type PostgresTestDatabase,
} from '@/database/postgres-test-database.test-helpers';
import { CONVERSATIONS_DOWNLOAD_SQL } from '../config/user-data-export.helpers';
import { groupTestKit } from './group-conversations.test-helpers';

describePostgres('Blocks, shared entries and deleting for oneself in groups on PostgreSQL', () => {
  let database: PostgresTestDatabase;
  let dataSource: DataSource;
  let kit: ReturnType<typeof groupTestKit>;
  const ids = { alice: 0, bob: 0, carol: 0, dan: 0 };

  const downloaded = async (userId: number, conversationId: number) =>
    (
      (await kit.query(CONVERSATIONS_DOWNLOAD_SQL, [userId])) as {
        conversation_id: number;
        body: string | null;
      }[]
    )
      .filter((row) => row.conversation_id === conversationId)
      .map((row) => row.body);

  beforeAll(async () => {
    database = await createPostgresTestDatabase();
    dataSource = database.dataSource;
    kit = groupTestKit(dataSource);
    for (const name of Object.keys(ids) as (keyof typeof ids)[]) {
      ids[name] = await kit.writer(name);
    }
    await kit.followEachOther(ids.alice, ids.bob);
    await kit.followEachOther(ids.alice, ids.carol);
    await kit.followEachOther(ids.alice, ids.dan);
  }, POSTGRES_SETUP_TIMEOUT_MS);

  afterAll(async () => {
    await database?.drop();
  });

  it('hides each of two members blocked either way from the other, while the group goes on for everyone', async () => {
    const group = await kit.groups.create(ids.alice, {
      memberIds: [ids.bob, ids.carol],
      name: 'Walkers',
      body: 'Hello all',
    });
    await kit.block(ids.bob, ids.carol);
    await kit.conversations.send(ids.carol, group.id, 'Carol here');

    // Carol's message is not counted for bob, nor told in his bell, which names the newest writer he sees
    await expect(kit.conversations.countUnread(ids.bob)).resolves.toEqual({ unreadCount: 1 });
    const [bobsBell] = await kit.messageNotifications(ids.bob);
    expect(bobsBell.actor?.username).toBe('alice');
    expect(bobsBell.conversation).toEqual(
      expect.objectContaining({
        messageCount: 1,
        excerpt: 'Hello all',
        group: { name: 'Walkers', memberNames: ['alice'] },
      }),
    );
    await kit.conversations.send(ids.bob, group.id, 'Bob here');
    await expect(kit.messageNotifications(ids.carol)).resolves.toEqual([]);

    // Neither sees the other's messages, name, list preview or download
    await expect(kit.bodies(ids.bob, group.id)).resolves.toEqual(['Hello all', 'Bob here']);
    await expect(kit.bodies(ids.carol, group.id)).resolves.toEqual(['Hello all', 'Carol here']);
    await expect(kit.members(ids.bob, group.id)).resolves.toEqual(['alice']);
    await expect(kit.members(ids.carol, group.id)).resolves.toEqual(['alice']);
    await expect(downloaded(ids.bob, group.id)).resolves.toEqual(['Hello all', 'Bob here']);
    const [carolsSummary] = (await kit.conversations.list(ids.carol)).conversations;
    expect(carolsSummary.lastMessage?.body).toBe('Carol here');
    // A message hidden from the reader cannot be deleted by its id either
    const hidden = (await kit.conversations.thread(ids.alice, group.id)).messages.find(
      (message) => message.body === 'Carol here',
    );
    await expect(
      kit.conversations.deleteMessage(ids.bob, group.id, hidden?.id ?? 0),
    ).rejects.toMatchObject({ response: { code: 'MESSAGE_NOT_FOUND' } });

    // Alice reads everyone
    await expect(kit.bodies(ids.alice, group.id)).resolves.toEqual([
      'Hello all',
      'Carol here',
      'Bob here',
    ]);
  });

  it('refuses a writer blocked either way by the creator, and a muted member’s messages stay out of the bell only', async () => {
    await kit.block(ids.dan, ids.alice);
    await expect(
      kit.groups.create(ids.alice, { memberIds: [ids.bob, ids.dan], body: 'Hi' }),
    ).rejects.toMatchObject({ response: { code: 'USER_NOT_FOUND' } });
    await kit.query('DELETE FROM user_blocks WHERE blocker_id = $1', [ids.dan]);

    const group = await kit.groups.create(ids.alice, { memberIds: [ids.bob, ids.dan], body: 'Again' });
    await kit.query('INSERT INTO user_mutes (user_id, muted_id) VALUES ($1, $2)', [ids.bob, ids.dan]);
    await kit.query('UPDATE conversation_members SET last_read_message_id = 2147483647 WHERE user_id = $1', [
      ids.bob,
    ]);
    await kit.conversations.send(ids.dan, group.id, 'Muted words');
    await expect(kit.bodies(ids.bob, group.id)).resolves.toEqual(['Again', 'Muted words']);
    expect(
      (await kit.messageNotifications(ids.bob)).map((notification) => notification.conversation?.id),
    ).not.toContain(group.id);
  });

  it('shows a shared entry to each member who may read it in the feed', async () => {
    const [{ id: diaryId }] = await kit.query(
      `INSERT INTO diaries (user_id, name, is_default) VALUES ($1, 'Out loud', false) RETURNING id`,
      [ids.alice],
    );
    const [{ id: entryId }] = await kit.query(
      `INSERT INTO entries (user_id, diary_id, date, content, visibility, title)
       VALUES ($1, $2, '2026-11-20', 'Text', 'public', 'River') RETURNING id`,
      [ids.alice, diaryId],
    );
    // Alice approves her followers
    await kit.query('UPDATE users SET followers_by_approval = true WHERE id = $1', [ids.alice]);
    const group = await kit.groups.create(ids.alice, {
      memberIds: [ids.bob, ids.dan],
      body: 'Read this',
      entryId,
    });

    const shared = async (userId: number) =>
      (await kit.conversations.thread(userId, group.id)).messages[0];
    await expect(shared(ids.bob)).resolves.toEqual(
      expect.objectContaining({ entry: expect.objectContaining({ id: entryId }) }),
    );
    // Once bob's follow is no longer approved, the entry is no longer shared with him, and still is with dan
    await kit.query(
      `UPDATE user_follows SET status = 'pending' WHERE follower_id = $1 AND followed_id = $2`,
      [ids.bob, ids.alice],
    );
    await expect(shared(ids.bob)).resolves.toEqual(
      expect.objectContaining({ entry: null, entryUnavailable: true }),
    );
    await expect(shared(ids.dan)).resolves.toEqual(
      expect.objectContaining({ entry: expect.objectContaining({ title: 'River' }) }),
    );
    await kit.query(`UPDATE user_follows SET status = 'approved'`);
    await kit.query('UPDATE users SET followers_by_approval = false WHERE id = $1', [ids.alice]);
  });

  it('deletes a group message or the whole group for one member only, and for good once no member has it', async () => {
    const group = await kit.groups.create(ids.alice, { memberIds: [ids.bob, ids.dan], body: 'One' });
    const two = await kit.conversations.send(ids.bob, group.id, 'Two');
    await kit.conversations.deleteMessage(ids.alice, group.id, two.id);
    await expect(kit.bodies(ids.alice, group.id)).resolves.toEqual(['One']);
    await expect(kit.bodies(ids.dan, group.id)).resolves.toEqual(['One', 'Two']);

    await kit.conversations.deleteConversation(ids.dan, group.id);
    await expect(kit.bodies(ids.dan, group.id)).resolves.toEqual([]);
    await expect(downloaded(ids.dan, group.id)).resolves.toEqual([null]);
    await kit.conversations.deleteMessage(ids.bob, group.id, two.id);
    await expect(
      kit.query('SELECT body FROM messages WHERE conversation_id = $1 ORDER BY id', [group.id]),
    ).resolves.toEqual([{ body: 'One' }]);
  });
});

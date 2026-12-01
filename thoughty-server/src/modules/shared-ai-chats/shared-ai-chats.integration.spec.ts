import type { DataSource } from 'typeorm';
import { featureFlagsWith } from '@/common/feature-flags/feature-flags.test-helpers';
import {
  Entry,
  EntryReport,
  NotificationRead,
  Setting,
  SharedAiChat,
  SharedAiChatComment,
  SharedAiChatLike,
  UserFollow,
} from '@/database/entities';
import {
  createPostgresTestDatabase,
  describePostgres,
  POSTGRES_SETUP_TIMEOUT_MS,
  type PostgresTestDatabase,
} from '@/database/postgres-test-database.test-helpers';
import { modelDefaultsWith } from '@/modules/ai/ai-model-defaults.test-helpers';
import { AdminModerationService } from '@/modules/moderation/admin-moderation.service';
import { ModerationQueueService } from '@/modules/moderation/moderation-queue.service';
import { ReportsService } from '@/modules/moderation/reports.service';
import { CommentPolicyService } from '@/modules/social/comment-policy.service';
import { NotificationsService } from '@/modules/social/notifications.service';
import { SharedAiChatSocialService } from './shared-ai-chat-social.service';
import { SharedAiChatsService } from './shared-ai-chats.service';
import { collectSharedAiChatsForDownload } from './shared-ai-chats-download';

/**
 * Sharing an entry's AI chat on PostgreSQL. Alice discussed three entries with the AI: a public one, one shared with
 * Bob alone (who follows her) and a private one. Carol reads the public one; Dave was chosen for nothing.
 */
describePostgres('Shared AI chats on PostgreSQL', () => {
  let database: PostgresTestDatabase;
  let dataSource: DataSource;
  let writer: SharedAiChatsService;
  let readers: SharedAiChatSocialService;
  let notifications: NotificationsService;
  let reports: ReportsService;
  const ids = { alice: 0, bob: 0, carol: 0, dave: 0, owner: 0 };
  const entries = { public: 0, selected: 0, private: 0 };
  const originalFetch = globalThis.fetch;
  const originalKey = process.env.OPENROUTER_API_KEY;

  const query = (sql: string, parameters: unknown[] = []) => dataSource.query(sql, parameters);
  const code = (expected: string) => expect.objectContaining({ response: expect.objectContaining({ code: expected }) });
  const count = async (table: string) => Number((await query(`SELECT COUNT(*)::int AS n FROM ${table}`))[0].n);
  const noticeKeys = async (userId: number) =>
    (await notifications.list(userId)).notifications.map((notification) => notification.id);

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
    for (const visibility of Object.keys(entries) as (keyof typeof entries)[]) {
      [{ id: entries[visibility] }] = await query(
        `INSERT INTO entries (user_id, diary_id, date, content, visibility, title)
         VALUES ($1, $2, '2026-11-30', 'Night walks', $3, $4) RETURNING id`,
        [ids.alice, diary, visibility, `A ${visibility} walk`],
      );
      await query(`INSERT INTO ai_chat_histories (user_id, entry_id, messages) VALUES ($1, $2, $3::jsonb)`, [
        ids.alice,
        entries[visibility],
        JSON.stringify([
          { role: 'user', content: `Why the ${visibility} walk?` },
          { role: 'assistant', content: 'Maybe the quiet.' },
        ]),
      ]);
    }
    await query(`INSERT INTO user_follows (follower_id, followed_id, status) VALUES ($1, $2, 'approved')`, [ids.bob, ids.alice]);
    await query('INSERT INTO entry_readers (entry_id, reader_id) VALUES ($1, $2)', [entries.selected, ids.bob]);

    const entryRepository = dataSource.getRepository(Entry);
    writer = new SharedAiChatsService(entryRepository, dataSource.getRepository(SharedAiChat));
    readers = new SharedAiChatSocialService(
      entryRepository,
      dataSource.getRepository(SharedAiChatLike),
      dataSource.getRepository(SharedAiChatComment),
      new CommentPolicyService(dataSource.getRepository(Setting), dataSource.getRepository(UserFollow)),
    );
    notifications = new NotificationsService(dataSource.getRepository(NotificationRead));
    process.env.OPENROUTER_API_KEY = 'sk-or-v1-shared';
    reports = new ReportsService(entryRepository, dataSource.getRepository(EntryReport), featureFlagsWith());
  }, POSTGRES_SETUP_TIMEOUT_MS);

  afterAll(async () => {
    globalThis.fetch = originalFetch;
    if (originalKey === undefined) delete process.env.OPENROUTER_API_KEY;
    else process.env.OPENROUTER_API_KEY = originalKey;
    await database?.drop();
  });

  it('shares the chat of a shared entry with exactly its audience, and never a private one', async () => {
    await expect(writer.share(ids.alice, entries.private)).rejects.toEqual(code('AI_CHAT_ENTRY_PRIVATE'));
    await expect(writer.share(ids.bob, entries.public)).rejects.toEqual(code('ENTRY_NOT_FOUND'));
    await expect(writer.share(ids.alice, entries.public)).resolves.toEqual(
      expect.objectContaining({ messageCount: 2, upToDate: true, entryShared: true }),
    );
    await writer.share(ids.alice, entries.selected);

    expect((await readers.read(ids.carol, entries.public)).messages[0].content).toBe('Why the public walk?');
    expect((await readers.read(ids.bob, entries.selected)).author.username).toBe('alice');
    // A reader outside the audience finds nothing there
    await expect(readers.read(ids.dave, entries.selected)).rejects.toEqual(code('ENTRY_NOT_FOUND'));
    await expect(readers.setLike(ids.dave, entries.selected, true)).rejects.toEqual(code('ENTRY_NOT_FOUND'));
    await expect(reports.report(ids.dave, entries.selected, { reason: 'spam' }, 'ai_chat')).rejects.toEqual(
      code('ENTRY_NOT_FOUND'),
    );
    await expect(readers.read(ids.carol, entries.private)).rejects.toEqual(code('ENTRY_NOT_FOUND'));
  });

  it('keeps the copy as shared until the writer updates it', async () => {
    await query(`UPDATE ai_chat_histories SET messages = messages || $3::jsonb WHERE user_id = $1 AND entry_id = $2`, [
      ids.alice,
      entries.public,
      JSON.stringify([{ role: 'user', content: 'And later?' }]),
    ]);
    expect(await writer.state(ids.alice, entries.public)).toEqual(expect.objectContaining({ messageCount: 2, upToDate: false }));
    expect((await readers.read(ids.carol, entries.public)).messages).toHaveLength(2);

    await writer.share(ids.alice, entries.public);
    expect((await readers.read(ids.carol, entries.public)).messages).toHaveLength(3);
    expect(await writer.state(ids.alice, entries.public)).toEqual(expect.objectContaining({ messageCount: 3, upToDate: true }));
  });

  it('tells the writer of likes and comments, and takes everything away at once when the entry is private or binned', async () => {
    await readers.setLike(ids.carol, entries.public, true);
    const comment = await readers.comment(ids.carol, entries.public, 'The quiet, yes.');
    expect(await noticeKeys(ids.alice)).toEqual(
      expect.arrayContaining([`aiChatComment:${comment.id}`, `aiChatLike:${entries.public}:${ids.carol}`]),
    );

    await query(`UPDATE entries SET visibility = 'private' WHERE id = $1`, [entries.public]);
    await expect(readers.read(ids.carol, entries.public)).rejects.toEqual(code('ENTRY_NOT_FOUND'));
    await expect(readers.comment(ids.carol, entries.public, 'Still there?')).rejects.toEqual(code('ENTRY_NOT_FOUND'));
    expect(await noticeKeys(ids.alice)).not.toContain(`aiChatComment:${comment.id}`);
    expect(await writer.state(ids.alice, entries.public)).toEqual(expect.objectContaining({ entryShared: false, messageCount: 3 }));

    await query(`UPDATE entries SET visibility = 'public', deleted_at = CURRENT_TIMESTAMP WHERE id = $1`, [entries.public]);
    await expect(readers.read(ids.carol, entries.public)).rejects.toEqual(code('ENTRY_NOT_FOUND'));

    await query(`UPDATE entries SET deleted_at = NULL WHERE id = $1`, [entries.public]);
    expect(await readers.read(ids.carol, entries.public)).toEqual(expect.objectContaining({ likeCount: 1, commentTotal: 1 }));
  });

  it('takes the chat away from a blocked reader, and a blocked writer’s comments from the reader', async () => {
    await query('INSERT INTO user_blocks (blocker_id, blocked_id) VALUES ($1, $2)', [ids.alice, ids.carol]);
    await expect(readers.read(ids.carol, entries.public)).rejects.toEqual(code('ENTRY_NOT_FOUND'));
    await expect(readers.setLike(ids.carol, entries.public, true)).rejects.toEqual(code('ENTRY_NOT_FOUND'));
    await query('DELETE FROM user_blocks WHERE blocker_id = $1', [ids.alice]);

    await query('INSERT INTO user_blocks (blocker_id, blocked_id) VALUES ($1, $2)', [ids.dave, ids.carol]);
    expect((await readers.read(ids.dave, entries.public)).comments).toEqual([]);
    expect((await readers.read(ids.bob, entries.public)).comments).toHaveLength(1);
    await query('DELETE FROM user_blocks WHERE blocker_id = $1', [ids.dave]);
  });

  it('hides the chats of a writer moderation keeps from sharing, and refuses their sharing and comments', async () => {
    await query(`UPDATE users SET sharing_suspended_until = CURRENT_TIMESTAMP + interval '1 day' WHERE id = $1`, [ids.alice]);
    await expect(readers.read(ids.carol, entries.public)).rejects.toEqual(code('ENTRY_NOT_FOUND'));
    await expect(writer.share(ids.alice, entries.public)).rejects.toEqual(code('SHARING_RESTRICTED'));
    await query(`UPDATE users SET sharing_suspended_until = NULL WHERE id = $1`, [ids.alice]);

    await query(`UPDATE users SET sharing_banned_at = CURRENT_TIMESTAMP WHERE id = $1`, [ids.dave]);
    await expect(readers.comment(ids.dave, entries.public, 'Hi')).rejects.toEqual(code('SHARING_RESTRICTED'));
    await query(`UPDATE users SET sharing_banned_at = NULL WHERE id = $1`, [ids.dave]);
    expect((await readers.read(ids.carol, entries.public)).commentTotal).toBe(1);
  });

  it('pre-checks a reported chat by its messages, and an admin removes it with its likes and comments', async () => {
    const sent: string[] = [];
    globalThis.fetch = jest.fn(async (_url: string, init: { body: string }) => {
      sent.push(init.body);
      return Response.json({ choices: [{ message: { content: '{"severity":"medium","rationale":"Unkind."}' } }] });
    }) as never;
    await reports.report(ids.bob, entries.public, { reason: 'harassment', note: 'About me' }, 'ai_chat');
    await expect(reports.report(ids.bob, entries.public, { reason: 'spam' }, 'ai_chat')).rejects.toEqual(
      code('REPORT_ALREADY_SENT'),
    );
    await reports.report(ids.bob, entries.public, { reason: 'spam' });

    const queue = new ModerationQueueService(dataSource, featureFlagsWith(), modelDefaultsWith());
    await expect(queue.precheckPending()).resolves.toBe(2);
    expect(sent[0]).toContain('Writer: Why the public walk?');
    expect(sent[0]).toContain('AI: Maybe the quiet.');
    expect(sent[0]).not.toContain('About me');

    const admin = new AdminModerationService(dataSource);
    const [entryCase] = (await admin.listOpen()).cases;
    expect(entryCase).toEqual(expect.objectContaining({ reporterCount: 1 }));
    expect(entryCase.aiChat).toEqual(
      expect.objectContaining({ reportCount: 1, messages: expect.arrayContaining([{ role: 'user', content: 'And later?' }]) }),
    );
    expect(entryCase.aiResults.map((result) => result.subject)).toEqual(['ai_chat', 'entry']);

    await admin.decide(ids.owner, entries.public, { outcome: 'uphold', removeAiChat: true });
    await expect(readers.read(ids.carol, entries.public)).rejects.toEqual(code('AI_CHAT_NOT_SHARED'));
    expect(await count('shared_ai_chat_likes')).toBe(0);
    expect(await count('shared_ai_chat_comments')).toBe(0);
    expect((await notifications.list(ids.alice)).notifications).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ type: 'moderation', moderation: expect.objectContaining({ action: 'remove_ai_chat' }) }),
      ]),
    );
  });

  it('removes the likes and comments when the writer unshares, and the account’s rows when it is purged', async () => {
    await writer.share(ids.alice, entries.public);
    await readers.setLike(ids.bob, entries.selected, true);
    await readers.comment(ids.bob, entries.selected, 'Thank you for this');
    const download = await collectSharedAiChatsForDownload(dataSource, ids.bob);
    expect(download.likesGiven).toEqual([expect.objectContaining({ entryId: entries.selected })]);
    expect(download.commentsWritten).toEqual([expect.objectContaining({ content: 'Thank you for this' })]);
    expect((await collectSharedAiChatsForDownload(dataSource, ids.alice)).shared).toEqual([
      expect.objectContaining({ entryId: entries.selected, likeCount: 1, commentCount: 1 }),
      expect.objectContaining({ entryId: entries.public, likeCount: 0, commentCount: 0 }),
    ]);

    // A deleted account's like and comment stop counting at once
    await query('UPDATE users SET deleted_at = CURRENT_TIMESTAMP WHERE id = $1', [ids.bob]);
    await query(`INSERT INTO entry_readers (entry_id, reader_id) VALUES ($1, $2)`, [entries.selected, ids.dave]);
    await query(`INSERT INTO user_follows (follower_id, followed_id, status) VALUES ($1, $2, 'approved')`, [ids.dave, ids.alice]);
    expect(await readers.read(ids.dave, entries.selected)).toEqual(expect.objectContaining({ likeCount: 0, commentTotal: 0 }));
    await query('UPDATE users SET deleted_at = NULL WHERE id = $1', [ids.bob]);

    await writer.unshare(ids.alice, entries.selected);
    expect(await count('shared_ai_chat_likes')).toBe(0);
    expect(await count('shared_ai_chat_comments')).toBe(0);
    await expect(readers.read(ids.bob, entries.selected)).rejects.toEqual(code('AI_CHAT_NOT_SHARED'));

    await query('DELETE FROM users WHERE id = $1', [ids.alice]);
    expect(await count('shared_ai_chats')).toBe(0);
  });
});

import type { DataSource } from 'typeorm';
import {
  createPostgresTestDatabase,
  describePostgres,
  POSTGRES_SETUP_TIMEOUT_MS,
  type PostgresTestDatabase,
} from '@/database/postgres-test-database.test-helpers';
import { collectAiChatsForDownload } from './ai-chat-download';

/**
 * The AI chats in the data download, on PostgreSQL. Alice discussed two entries with the AI, one of them now in the
 * recycle bin; Bob discussed one of his own.
 */
describePostgres('AI chats in the data download on PostgreSQL', () => {
  let database: PostgresTestDatabase;
  let dataSource: DataSource;
  const ids = { alice: 0, bob: 0 };
  const entries = { kept: 0, binned: 0, bobs: 0 };

  const query = (sql: string, parameters: unknown[] = []) => dataSource.query(sql, parameters);
  const addEntry = async (userId: number, content: string) => {
    const [{ id: diary }] = await query(`SELECT id FROM diaries WHERE user_id = $1`, [userId]);
    const [{ id }] = await query(
      `INSERT INTO entries (user_id, diary_id, date, content) VALUES ($1, $2, '2026-11-30', $3) RETURNING id`,
      [userId, diary, content],
    );
    return id as number;
  };
  const saveChat = (userId: number, entryId: number, messages: unknown[], at: string) =>
    query(
      `INSERT INTO ai_chat_histories (user_id, entry_id, messages, created_at, updated_at) VALUES ($1, $2, $3::jsonb, $4, $4)`,
      [userId, entryId, JSON.stringify(messages), at],
    );

  beforeAll(async () => {
    database = await createPostgresTestDatabase();
    dataSource = database.dataSource;
    for (const name of Object.keys(ids) as (keyof typeof ids)[]) {
      [{ id: ids[name] }] = await query(
        `INSERT INTO users (username, email, auth_provider) VALUES ($1, $2, 'local') RETURNING id`,
        [name, `${name}@example.com`],
      );
      await query(`INSERT INTO diaries (user_id, name, is_default) VALUES ($1, 'Thoughts', true)`, [ids[name]]);
    }
    entries.kept = await addEntry(ids.alice, 'Night walks');
    entries.binned = await addEntry(ids.alice, 'An old worry');
    entries.bobs = await addEntry(ids.bob, 'Bob alone');
    await saveChat(ids.alice, entries.binned, [{ role: 'user', content: 'Why the worry?' }], '2026-11-30T08:00:00Z');
    await saveChat(ids.alice, entries.kept, [
      { role: 'user', content: 'Why at night?' },
      { role: 'assistant', content: 'Maybe the quiet.' },
    ], '2026-11-30T09:00:00Z');
    await saveChat(ids.bob, entries.bobs, [{ role: 'user', content: 'Bob’s question' }], '2026-11-30T07:00:00Z');
    await query('UPDATE entries SET deleted_at = CURRENT_TIMESTAMP WHERE id = $1', [entries.binned]);
  }, POSTGRES_SETUP_TIMEOUT_MS);

  afterAll(async () => {
    await database?.drop();
  });

  it('holds the writer’s own chats, oldest first, recycle bin included, with every message as saved', async () => {
    const chats = await collectAiChatsForDownload(dataSource, ids.alice);

    expect(chats).toEqual([
      { entryId: entries.binned, messages: [{ role: 'user', content: 'Why the worry?' }], createdAt: new Date('2026-11-30T08:00:00Z'), updatedAt: new Date('2026-11-30T08:00:00Z') },
      {
        entryId: entries.kept,
        messages: [
          { role: 'user', content: 'Why at night?' },
          { role: 'assistant', content: 'Maybe the quiet.' },
        ],
        createdAt: new Date('2026-11-30T09:00:00Z'),
        updatedAt: new Date('2026-11-30T09:00:00Z'),
      },
    ]);
    expect(JSON.stringify(chats)).not.toContain('Bob’s question');
  });

  it('loses a chat with its entry once the entry is removed for good', async () => {
    await query('DELETE FROM entries WHERE id = $1', [entries.binned]);

    expect((await collectAiChatsForDownload(dataSource, ids.alice)).map((chat) => chat.entryId)).toEqual([entries.kept]);
    expect(await collectAiChatsForDownload(dataSource, ids.bob)).toHaveLength(1);
  });
});

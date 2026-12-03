import { SpanishEntrySearch1792368000000 } from './migrations/1792368000000-spanish-entry-search';
import {
  createPostgresTestDatabase,
  describePostgres,
  POSTGRES_SETUP_TIMEOUT_MS,
  type PostgresTestDatabase,
} from './postgres-test-database.test-helpers';

describePostgres('SpanishEntrySearch1792368000000 on PostgreSQL', () => {
  let database: PostgresTestDatabase;

  beforeAll(async () => {
    database = await createPostgresTestDatabase();
  }, POSTGRES_SETUP_TIMEOUT_MS);

  afterAll(async () => {
    await database?.drop();
  });

  it('computes the search vector of entries already written again with Spanish word forms, and goes back', async () => {
    const query = (sql: string, parameters: unknown[] = []) => database.dataSource.query(sql, parameters);
    const queryRunner = database.dataSource.createQueryRunner();
    const migration = new SpanishEntrySearch1792368000000();
    await migration.down(queryRunner);
    const [{ id: userId }] = await query(
      `INSERT INTO users (username, email, auth_provider) VALUES ('writer', 'writer@example.com', 'local') RETURNING id`,
    );
    const [{ id: entryId }] = await query(
      `INSERT INTO entries (user_id, date, content, title, tags) VALUES ($1, '2024-03-14', 'Caminando por la playa.', 'Recuerdos', '{hermanos}') RETURNING id`,
      [userId],
    );
    const matching = async (config: string, words: string) =>
      (await query(`SELECT id FROM entries WHERE search_vector @@ to_tsquery($1::regconfig, $2)`, [config, words])).map(
        (row: { id: number }) => row.id,
      );
    const hasSpanishConfig = async () =>
      (await query(`SELECT 1 FROM pg_ts_config WHERE cfgname = 'thoughty_es'`)).length === 1;

    expect(await hasSpanishConfig()).toBe(false);
    await migration.up(queryRunner);

    expect(await hasSpanishConfig()).toBe(true);
    // The content, the title and the tags, each in its Spanish stem
    expect(await matching('thoughty_es', 'caminar')).toEqual([entryId]);
    expect(await matching('thoughty_es', 'recuerdo')).toEqual([entryId]);
    expect(await matching('thoughty_es', 'hermana')).toEqual([entryId]);
    expect(await matching('thoughty_en', 'playa')).toEqual([entryId]);
    const [column] = await query(
      `SELECT is_nullable, is_generated FROM information_schema.columns WHERE table_name = 'entries' AND column_name = 'search_vector'`,
    );
    expect(column).toEqual({ is_nullable: 'NO', is_generated: 'ALWAYS' });
    await expect(query(`SELECT indexname FROM pg_indexes WHERE indexname = 'idx_entries_user_search_vector'`)).resolves.toHaveLength(1);

    // A later edit is read in Spanish too
    await query(`UPDATE entries SET content = 'Cantaba en el coche.' WHERE id = $1`, [entryId]);
    expect(await matching('thoughty_es', 'cantar')).toEqual([entryId]);

    await migration.down(queryRunner);
    expect(await hasSpanishConfig()).toBe(false);
    expect(await matching('thoughty_fr', 'cantar')).toEqual([]);
    expect(await matching('thoughty_en', 'coche')).toEqual([entryId]);
    await migration.up(queryRunner);
    await queryRunner.release();
  });
});

import type { QueryRunner } from 'typeorm';
import { SpanishEntrySearch1792368000000 } from './migrations/1792368000000-spanish-entry-search';

describe('SpanishEntrySearch1792368000000', () => {
  const queryRunner = { query: jest.fn() } as unknown as QueryRunner;
  const sqlOf = () => (queryRunner.query as jest.Mock).mock.calls[0][0] as string;
  const inOrder = (sql: string, statements: string[]) => {
    const positions = statements.map((statement) => sql.indexOf(statement));
    expect(positions.every((position) => position >= 0)).toBe(true);
    expect([...positions].sort((left, right) => left - right)).toEqual(positions);
  };

  beforeEach(() => jest.clearAllMocks());

  it('creates an accent-blind Spanish configuration and reads every field in it beside English and French', async () => {
    await new SpanishEntrySearch1792368000000().up(queryRunner);

    expect(queryRunner.query).toHaveBeenCalledTimes(1);
    const sql = sqlOf();
    expect(sql).toMatch(/CREATE TEXT SEARCH CONFIGURATION thoughty_es \(COPY = pg_catalog\.spanish\);/);
    expect(sql).toMatch(/ALTER TEXT SEARCH CONFIGURATION thoughty_es\s+ALTER MAPPING FOR hword, hword_part, word WITH unaccent, spanish_stem;/);
    for (const config of ['thoughty_en', 'thoughty_fr', 'thoughty_es']) {
      expect(sql).toContain(`setweight(to_tsvector('${config}', COALESCE(array_to_string(tags, ' '), '')), 'A')`);
      expect(sql).toContain(`setweight(to_tsvector('${config}', COALESCE(title, '')), 'A')`);
      expect(sql).toContain(`setweight(to_tsvector('${config}', COALESCE(content, '')), 'B')`);
    }
    inOrder(sql, [
      'CREATE TEXT SEARCH CONFIGURATION thoughty_es',
      'DROP INDEX IF EXISTS idx_entries_user_search_vector',
      'ALTER TABLE entries DROP COLUMN IF EXISTS search_vector',
      'CREATE OR REPLACE FUNCTION entry_search_vector(title TEXT, content TEXT, tags TEXT[]) RETURNS tsvector',
      'ADD COLUMN search_vector tsvector NOT NULL\n        GENERATED ALWAYS AS (entry_search_vector(title, content, tags)) STORED',
      'CREATE INDEX idx_entries_user_search_vector ON entries USING GIN (user_id, search_vector)',
    ]);
  });

  it('goes back to English and French before dropping the Spanish configuration', async () => {
    await new SpanishEntrySearch1792368000000().down(queryRunner);

    const sql = sqlOf();
    expect(sql).not.toContain("to_tsvector('thoughty_es'");
    expect(sql).toContain("setweight(to_tsvector('thoughty_fr', COALESCE(content, '')), 'B')");
    inOrder(sql, [
      'ALTER TABLE entries DROP COLUMN IF EXISTS search_vector',
      'CREATE OR REPLACE FUNCTION entry_search_vector(title TEXT, content TEXT, tags TEXT[])',
      'GENERATED ALWAYS AS (entry_search_vector(title, content, tags)) STORED',
      'CREATE INDEX idx_entries_user_search_vector',
      'DROP TEXT SEARCH CONFIGURATION IF EXISTS thoughty_es',
    ]);
  });
});

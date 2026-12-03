import type { MigrationInterface, QueryRunner } from 'typeorm';

/** The search vector's function, reading tags and title above content in each of `configs`. */
function searchVectorFunction(configs: readonly string[]): string {
  const weighted = (field: string, weight: string) =>
    configs.map((config) => `setweight(to_tsvector('${config}', COALESCE(${field}, '')), '${weight}')`);
  const parts = [
    ...weighted("array_to_string(tags, ' ')", 'A'),
    ...weighted('title', 'A'),
    ...weighted('content', 'B'),
  ];
  return `
      CREATE OR REPLACE FUNCTION entry_search_vector(title TEXT, content TEXT, tags TEXT[]) RETURNS tsvector
        LANGUAGE sql IMMUTABLE PARALLEL SAFE
        SET search_path FROM CURRENT
        AS $$
          SELECT ${parts.join('\n              || ')}
        $$;`;
}

/** The generated column and its index, computed again from the function as it now reads. */
const RECOMPUTE_SEARCH_VECTOR = `
      ALTER TABLE entries ADD COLUMN search_vector tsvector NOT NULL
        GENERATED ALWAYS AS (entry_search_vector(title, content, tags)) STORED;
      CREATE INDEX idx_entries_user_search_vector ON entries USING GIN (user_id, search_vector);`;

const DROP_SEARCH_VECTOR = `
      DROP INDEX IF EXISTS idx_entries_user_search_vector;
      ALTER TABLE entries DROP COLUMN IF EXISTS search_vector;`;

/**
 * Spanish word forms in the keyword search: a `thoughty_es` configuration (PostgreSQL's Spanish stemmer, accents
 * removed, as `thoughty_fr` does for French) joins English and French in every entry's search vector, so
 * "caminar" finds "caminando". The generated column depends on the function, so it is dropped while the function
 * changes and computed again for every entry.
 */
export class SpanishEntrySearch1792368000000 implements MigrationInterface {
  name = 'SpanishEntrySearch1792368000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TEXT SEARCH CONFIGURATION thoughty_es (COPY = pg_catalog.spanish);
      ALTER TEXT SEARCH CONFIGURATION thoughty_es
        ALTER MAPPING FOR hword, hword_part, word WITH unaccent, spanish_stem;
${DROP_SEARCH_VECTOR}
${searchVectorFunction(['thoughty_en', 'thoughty_fr', 'thoughty_es'])}
${RECOMPUTE_SEARCH_VECTOR}
    `);
  }

  /** The search vector goes back to English and French word forms, and the Spanish configuration is dropped. */
  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
${DROP_SEARCH_VECTOR}
${searchVectorFunction(['thoughty_en', 'thoughty_fr'])}
${RECOMPUTE_SEARCH_VECTOR}
      DROP TEXT SEARCH CONFIGURATION IF EXISTS thoughty_es;
    `);
  }
}

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** The trigger emptying the Saved lists of an entry the feed no longer shows, `shared` being its visibility test. */
const savesTrigger = (shared: string) => `
      DROP TRIGGER IF EXISTS trg_entries_drop_unshown_saves ON entries;
      CREATE TRIGGER trg_entries_drop_unshown_saves
        AFTER UPDATE OF visibility, is_locked, diary_locked, is_archived, moderation_status, deleted_at
        ON entries
        FOR EACH ROW
        WHEN (
          ${shared}
          OR NEW.is_archived
          OR NEW.moderation_status <> 'visible'
          OR NEW.deleted_at IS NOT NULL
        )
        EXECUTE FUNCTION entries_drop_unshown_saves();`;

/**
 * Entries shared with selected people. A writer keeps named lists of their approved followers (`reader_lists`, a
 * name unique per writer whatever its case, with `reader_list_members`), and an entry whose visibility is
 * `selected` names its readers one by one (`entry_readers`) and by list (`entry_reader_lists`). A list is kept by
 * reference: changing its members changes who reads every entry using it, and deleting it takes those readers
 * away from them. Every row goes with its entry, its list or either account. An entry shared with selected people
 * stays in the Saved lists of the readers who saved it, as a public one does: the trigger that empties them now
 * fires for an entry no longer in the feed for anyone (private, archived, moderated or in the recycle bin).
 */
export class EntryAudiences1791244800000 implements MigrationInterface {
  name = 'EntryAudiences1791244800000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE reader_lists (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        name VARCHAR(60) NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
      CREATE UNIQUE INDEX uq_reader_lists_user_name ON reader_lists (user_id, lower(name));

      CREATE TABLE reader_list_members (
        list_id INTEGER NOT NULL REFERENCES reader_lists(id) ON DELETE CASCADE,
        member_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        PRIMARY KEY (list_id, member_id)
      );
      CREATE INDEX idx_reader_list_members_member ON reader_list_members(member_id);

      CREATE TABLE entry_readers (
        entry_id INTEGER NOT NULL REFERENCES entries(id) ON DELETE CASCADE,
        reader_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        PRIMARY KEY (entry_id, reader_id)
      );
      CREATE INDEX idx_entry_readers_reader ON entry_readers(reader_id);

      CREATE TABLE entry_reader_lists (
        entry_id INTEGER NOT NULL REFERENCES entries(id) ON DELETE CASCADE,
        list_id INTEGER NOT NULL REFERENCES reader_lists(id) ON DELETE CASCADE,
        PRIMARY KEY (entry_id, list_id)
      );
      CREATE INDEX idx_entry_reader_lists_list ON entry_reader_lists(list_id);

      ${savesTrigger("NEW.visibility NOT IN ('public', 'selected')")}
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      UPDATE entries SET visibility = 'private' WHERE visibility = 'selected';
      ${savesTrigger("NEW.visibility <> 'public'")}
      DROP TABLE IF EXISTS entry_reader_lists;
      DROP TABLE IF EXISTS entry_readers;
      DROP TABLE IF EXISTS reader_list_members;
      DROP TABLE IF EXISTS reader_lists;
    `);
  }
}

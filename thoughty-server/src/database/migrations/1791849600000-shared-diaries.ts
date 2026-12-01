import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Shared diaries (ADR 0026). `diary_members` holds who is in a diary besides its writer: its owner (`owner`, added
 * with the first invite) and the co-writers they invited (`coWriter`), each `invited` until they accept and `active`
 * after. A row goes with the diary, the member's account and, for `invited_by`, leaves the inviter out.
 *
 * Each entry revision records who made the edit that replaced it (`edited_by`); every revision so far was made by
 * the entry's writer. An entry a co-writer left behind in a shared diary belongs to the diary's owner from then on
 * and remembers who wrote it (`former_author_id`, emptied with that account, while `by_former_member` stays).
 *
 * The journal list now reads both (who is in a shared diary, and the name and picture of who wrote an entry), so
 * the list's version moves on with them too: a membership changes its member's version (`entry_list_changed`), and
 * a new name or picture the versions of the owners of the entries that writer left behind.
 */
export class SharedDiaries1791849600000 implements MigrationInterface {
  name = 'SharedDiaries1791849600000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE diary_members (
        id SERIAL PRIMARY KEY,
        diary_id INTEGER NOT NULL REFERENCES diaries(id) ON DELETE CASCADE,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        role VARCHAR(10) NOT NULL CONSTRAINT chk_diary_members_role CHECK (role IN ('owner', 'coWriter')),
        status VARCHAR(10) NOT NULL CONSTRAINT chk_diary_members_status CHECK (status IN ('invited', 'active')),
        invited_by INTEGER NULL REFERENCES users(id) ON DELETE SET NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        joined_at TIMESTAMPTZ NULL,
        CONSTRAINT uq_diary_members_diary_user UNIQUE (diary_id, user_id)
      );
      CREATE INDEX idx_diary_members_user_status ON diary_members(user_id, status);

      ALTER TABLE entry_revisions ADD COLUMN edited_by INTEGER NULL REFERENCES users(id) ON DELETE SET NULL;
      UPDATE entry_revisions SET edited_by = user_id;
      CREATE INDEX idx_entry_revisions_edited_by ON entry_revisions(edited_by);

      ALTER TABLE entries
        ADD COLUMN former_author_id INTEGER NULL REFERENCES users(id) ON DELETE SET NULL,
        ADD COLUMN by_former_member BOOLEAN NOT NULL DEFAULT false;
      CREATE INDEX idx_entries_former_author ON entries(former_author_id) WHERE former_author_id IS NOT NULL;

      CREATE CONSTRAINT TRIGGER trg_diary_members_entry_list_version
        AFTER INSERT OR UPDATE OR DELETE ON diary_members
        DEFERRABLE INITIALLY DEFERRED
        FOR EACH ROW EXECUTE FUNCTION entry_list_changed();

      CREATE FUNCTION entry_list_author_changed() RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN
        PERFORM bump_entry_list_version(owner.user_id)
           FROM (SELECT DISTINCT user_id FROM entries WHERE former_author_id = NEW.id) owner;
        RETURN NULL;
      END
      $$;
      CREATE CONSTRAINT TRIGGER trg_users_entry_list_version
        AFTER UPDATE OF username, avatar_url ON users
        DEFERRABLE INITIALLY DEFERRED
        FOR EACH ROW
        WHEN (OLD.username IS DISTINCT FROM NEW.username OR OLD.avatar_url IS DISTINCT FROM NEW.avatar_url)
        EXECUTE FUNCTION entry_list_author_changed();
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP TRIGGER IF EXISTS trg_users_entry_list_version ON users;
      DROP FUNCTION IF EXISTS entry_list_author_changed();
      DROP TRIGGER IF EXISTS trg_diary_members_entry_list_version ON diary_members;
      ALTER TABLE entries DROP COLUMN IF EXISTS by_former_member, DROP COLUMN IF EXISTS former_author_id;
      ALTER TABLE entry_revisions DROP COLUMN IF EXISTS edited_by;
      DROP TABLE IF EXISTS diary_members;
    `);
  }
}

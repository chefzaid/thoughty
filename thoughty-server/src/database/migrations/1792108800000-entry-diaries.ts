import type { MigrationInterface, QueryRunner } from 'typeorm';

/** The body of `shared_diary_entry_changed` before this migration, put back on the way down. */
const ENTRY_CHANGED_BEFORE = `
      BEGIN
        IF TG_OP <> 'INSERT' AND OLD.sealed_until IS NULL AND NOT (OLD.is_locked OR OLD.diary_locked) THEN
          PERFORM notify_shared_diary_entries(OLD.diary_id, OLD.user_id);
        END IF;
        IF TG_OP <> 'DELETE' AND NEW.sealed_until IS NULL AND NOT (NEW.is_locked OR NEW.diary_locked) THEN
          PERFORM notify_shared_diary_entries(NEW.diary_id, NEW.user_id);
        END IF;
        RETURN NULL;
      END`;

/** The body of `shared_diary_attachment_changed` before this migration, put back on the way down. */
const ATTACHMENT_CHANGED_BEFORE = `
      BEGIN
        PERFORM notify_shared_diary_entries(e.diary_id, e.user_id)
           FROM entries e
          WHERE e.id IN (
                  CASE WHEN TG_OP <> 'INSERT' THEN OLD.entry_id END,
                  CASE WHEN TG_OP <> 'DELETE' THEN NEW.entry_id END
                )
            AND e.sealed_until IS NULL AND NOT (e.is_locked OR e.diary_locked);
        RETURN NULL;
      END`;

/**
 * An entry in several diaries (ADR 0027). `entries.diary_id` stays the entry's home, whose settings apply;
 * `entry_diaries` holds the other diaries it is shown in, never a copy. The database keeps the links consistent
 * whatever path writes:
 *
 * - a link to the entry's home is never kept: one inserted is skipped, and an entry that moves there drops it;
 * - an entry that changes hands (a co-writer's entry left behind passes to the diary's owner) keeps only its home;
 * - a co-writer's membership that ends drops the links of their entries to that diary;
 * - a link change moves the journal list's version on for the entry's writer and the diary's owner, and tells the
 *   members of a diary with an active co-writer in real time; an entry or file change tells the shared diaries the
 *   entry is shown in too, as it tells its home (ADR 0026, slice 2).
 */
export class EntryDiaries1792108800000 implements MigrationInterface {
  name = 'EntryDiaries1792108800000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE entry_diaries (
        entry_id INTEGER NOT NULL REFERENCES entries(id) ON DELETE CASCADE,
        diary_id INTEGER NOT NULL REFERENCES diaries(id) ON DELETE CASCADE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT pk_entry_diaries PRIMARY KEY (entry_id, diary_id)
      );
      CREATE INDEX idx_entry_diaries_diary ON entry_diaries(diary_id, entry_id);

      CREATE FUNCTION entry_diary_link_checked() RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN
        IF EXISTS (SELECT 1 FROM entries WHERE id = NEW.entry_id AND diary_id = NEW.diary_id) THEN
          RETURN NULL;
        END IF;
        RETURN NEW;
      END
      $$;
      CREATE TRIGGER trg_entry_diaries_not_home
        BEFORE INSERT OR UPDATE ON entry_diaries
        FOR EACH ROW EXECUTE FUNCTION entry_diary_link_checked();

      CREATE FUNCTION entry_home_changed() RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN
        IF NEW.user_id IS DISTINCT FROM OLD.user_id THEN
          DELETE FROM entry_diaries WHERE entry_id = NEW.id;
        ELSE
          DELETE FROM entry_diaries WHERE entry_id = NEW.id AND diary_id = NEW.diary_id;
        END IF;
        RETURN NULL;
      END
      $$;
      CREATE TRIGGER trg_entries_home_changed
        AFTER UPDATE OF diary_id, user_id ON entries
        FOR EACH ROW
        WHEN (OLD.diary_id IS DISTINCT FROM NEW.diary_id OR OLD.user_id IS DISTINCT FROM NEW.user_id)
        EXECUTE FUNCTION entry_home_changed();

      CREATE FUNCTION diary_membership_ended() RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN
        DELETE FROM entry_diaries ed
         USING entries e
         WHERE ed.entry_id = e.id AND ed.diary_id = OLD.diary_id AND e.user_id = OLD.user_id;
        RETURN NULL;
      END
      $$;
      CREATE TRIGGER trg_diary_members_links_ended
        AFTER DELETE ON diary_members
        FOR EACH ROW
        WHEN (OLD.role = 'coWriter')
        EXECUTE FUNCTION diary_membership_ended();

      CREATE FUNCTION entry_diary_list_changed() RETURNS trigger LANGUAGE plpgsql AS $$
      DECLARE
        link entry_diaries;
      BEGIN
        IF TG_OP = 'DELETE' THEN link := OLD; ELSE link := NEW; END IF;
        PERFORM bump_entry_list_version((SELECT user_id FROM entries WHERE id = link.entry_id));
        PERFORM bump_entry_list_version((SELECT user_id FROM diaries WHERE id = link.diary_id));
        PERFORM notify_shared_diary_entries(link.diary_id, e.user_id)
           FROM entries e
          WHERE e.id = link.entry_id AND e.sealed_until IS NULL AND NOT (e.is_locked OR e.diary_locked);
        RETURN NULL;
      END
      $$;
      CREATE CONSTRAINT TRIGGER trg_entry_diaries_entry_list_version
        AFTER INSERT OR DELETE ON entry_diaries
        DEFERRABLE INITIALLY DEFERRED
        FOR EACH ROW EXECUTE FUNCTION entry_diary_list_changed();

      CREATE OR REPLACE FUNCTION shared_diary_entry_changed() RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN
        IF TG_OP <> 'INSERT' AND OLD.sealed_until IS NULL AND NOT (OLD.is_locked OR OLD.diary_locked) THEN
          PERFORM notify_shared_diary_entries(OLD.diary_id, OLD.user_id);
        END IF;
        IF TG_OP <> 'DELETE' AND NEW.sealed_until IS NULL AND NOT (NEW.is_locked OR NEW.diary_locked) THEN
          PERFORM notify_shared_diary_entries(NEW.diary_id, NEW.user_id);
        END IF;
        IF TG_OP = 'UPDATE' THEN
          PERFORM notify_shared_diary_entries(ed.diary_id, NEW.user_id)
             FROM entry_diaries ed
            WHERE ed.entry_id = NEW.id
              AND ((OLD.sealed_until IS NULL AND NOT (OLD.is_locked OR OLD.diary_locked))
                OR (NEW.sealed_until IS NULL AND NOT (NEW.is_locked OR NEW.diary_locked)));
        END IF;
        RETURN NULL;
      END
      $$;

      CREATE OR REPLACE FUNCTION shared_diary_attachment_changed() RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN
        PERFORM notify_shared_diary_entries(shown.diary_id, e.user_id)
           FROM entries e
           CROSS JOIN LATERAL (
             SELECT e.diary_id UNION SELECT ed.diary_id FROM entry_diaries ed WHERE ed.entry_id = e.id
           ) shown(diary_id)
          WHERE e.id IN (
                  CASE WHEN TG_OP <> 'INSERT' THEN OLD.entry_id END,
                  CASE WHEN TG_OP <> 'DELETE' THEN NEW.entry_id END
                )
            AND e.sealed_until IS NULL AND NOT (e.is_locked OR e.diary_locked);
        RETURN NULL;
      END
      $$;
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE OR REPLACE FUNCTION shared_diary_attachment_changed() RETURNS trigger LANGUAGE plpgsql AS $$${ATTACHMENT_CHANGED_BEFORE}
      $$;
      CREATE OR REPLACE FUNCTION shared_diary_entry_changed() RETURNS trigger LANGUAGE plpgsql AS $$${ENTRY_CHANGED_BEFORE}
      $$;
      DROP TRIGGER IF EXISTS trg_entry_diaries_entry_list_version ON entry_diaries;
      DROP FUNCTION IF EXISTS entry_diary_list_changed();
      DROP TRIGGER IF EXISTS trg_diary_members_links_ended ON diary_members;
      DROP FUNCTION IF EXISTS diary_membership_ended();
      DROP TRIGGER IF EXISTS trg_entries_home_changed ON entries;
      DROP FUNCTION IF EXISTS entry_home_changed();
      DROP TRIGGER IF EXISTS trg_entry_diaries_not_home ON entry_diaries;
      DROP FUNCTION IF EXISTS entry_diary_link_checked();
      DROP TABLE IF EXISTS entry_diaries;
    `);
  }
}

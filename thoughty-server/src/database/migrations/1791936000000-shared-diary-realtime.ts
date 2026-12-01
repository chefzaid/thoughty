import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Shared diaries in real time (ADR 0026, slice 2, on the socket of ADR 0025). The database itself says when what a
 * shared diary's members see changed, so no write path (an entry, its files, the recycle bin, a move, a member
 * leaving, a raw statement) can forget to:
 *
 * - an entry written, changed, moved, deleted, restored or purged in a diary with an active co-writer sends
 *   `{"type":"diaryEntries","diaryId":N,"authorId":A}` on the real-time channel, for its diary before and after the
 *   change; a sealed time capsule or a locked entry, which no other member sees, sends nothing;
 * - a file added to or taken off such an entry does the same;
 * - an active membership that starts, ends or changes sends `{"type":"diaryMembers","diaryId":N,"userId":U}`.
 *
 * The triggers run at commit (deferred), so they read the memberships as the transaction leaves them, and a
 * notification leaves only for a write that committed. PostgreSQL sends identical payloads of one transaction once,
 * so a bulk change in one diary by one writer is one notification. Each API replica then finds which of its own
 * sockets the event concerns (`RealtimeAudienceService`), so a member removed meanwhile is not told.
 */
export class SharedDiaryRealtime1791936000000 implements MigrationInterface {
  name = 'SharedDiaryRealtime1791936000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE FUNCTION notify_shared_diary_entries(diary integer, author integer) RETURNS void LANGUAGE plpgsql AS $$
      BEGIN
        IF diary IS NOT NULL AND EXISTS (
          SELECT 1 FROM diary_members WHERE diary_id = diary AND role = 'coWriter' AND status = 'active'
        ) THEN
          PERFORM pg_notify('thoughty_realtime',
            json_build_object('type', 'diaryEntries', 'diaryId', diary, 'authorId', author)::text);
        END IF;
      END
      $$;

      CREATE FUNCTION shared_diary_entry_changed() RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN
        IF TG_OP <> 'INSERT' AND OLD.sealed_until IS NULL AND NOT (OLD.is_locked OR OLD.diary_locked) THEN
          PERFORM notify_shared_diary_entries(OLD.diary_id, OLD.user_id);
        END IF;
        IF TG_OP <> 'DELETE' AND NEW.sealed_until IS NULL AND NOT (NEW.is_locked OR NEW.diary_locked) THEN
          PERFORM notify_shared_diary_entries(NEW.diary_id, NEW.user_id);
        END IF;
        RETURN NULL;
      END
      $$;
      CREATE CONSTRAINT TRIGGER trg_entries_shared_diary_realtime
        AFTER INSERT OR DELETE ON entries
        DEFERRABLE INITIALLY DEFERRED
        FOR EACH ROW EXECUTE FUNCTION shared_diary_entry_changed();
      CREATE CONSTRAINT TRIGGER trg_entries_shared_diary_realtime_update
        AFTER UPDATE ON entries
        DEFERRABLE INITIALLY DEFERRED
        FOR EACH ROW
        WHEN (OLD.* IS DISTINCT FROM NEW.*)
        EXECUTE FUNCTION shared_diary_entry_changed();

      CREATE FUNCTION shared_diary_attachment_changed() RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN
        PERFORM notify_shared_diary_entries(e.diary_id, e.user_id)
           FROM entries e
          WHERE e.id IN (
                  CASE WHEN TG_OP <> 'INSERT' THEN OLD.entry_id END,
                  CASE WHEN TG_OP <> 'DELETE' THEN NEW.entry_id END
                )
            AND e.sealed_until IS NULL AND NOT (e.is_locked OR e.diary_locked);
        RETURN NULL;
      END
      $$;
      CREATE CONSTRAINT TRIGGER trg_attachments_shared_diary_realtime
        AFTER INSERT OR UPDATE OF entry_id, poster_filename OR DELETE ON attachments
        DEFERRABLE INITIALLY DEFERRED
        FOR EACH ROW EXECUTE FUNCTION shared_diary_attachment_changed();

      CREATE FUNCTION shared_diary_member_changed() RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN
        IF TG_OP <> 'INSERT' AND OLD.status = 'active' THEN
          PERFORM pg_notify('thoughty_realtime',
            json_build_object('type', 'diaryMembers', 'diaryId', OLD.diary_id, 'userId', OLD.user_id)::text);
        END IF;
        IF TG_OP <> 'DELETE' AND NEW.status = 'active' THEN
          PERFORM pg_notify('thoughty_realtime',
            json_build_object('type', 'diaryMembers', 'diaryId', NEW.diary_id, 'userId', NEW.user_id)::text);
        END IF;
        RETURN NULL;
      END
      $$;
      CREATE CONSTRAINT TRIGGER trg_diary_members_realtime
        AFTER INSERT OR UPDATE OR DELETE ON diary_members
        DEFERRABLE INITIALLY DEFERRED
        FOR EACH ROW EXECUTE FUNCTION shared_diary_member_changed();
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP TRIGGER IF EXISTS trg_diary_members_realtime ON diary_members;
      DROP FUNCTION IF EXISTS shared_diary_member_changed();
      DROP TRIGGER IF EXISTS trg_attachments_shared_diary_realtime ON attachments;
      DROP FUNCTION IF EXISTS shared_diary_attachment_changed();
      DROP TRIGGER IF EXISTS trg_entries_shared_diary_realtime_update ON entries;
      DROP TRIGGER IF EXISTS trg_entries_shared_diary_realtime ON entries;
      DROP FUNCTION IF EXISTS shared_diary_entry_changed();
      DROP FUNCTION IF EXISTS notify_shared_diary_entries(integer, integer);
    `);
  }
}

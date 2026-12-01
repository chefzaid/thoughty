import type { QueryRunner } from 'typeorm';
import { SharedDiaryRealtime1791936000000 } from './migrations/1791936000000-shared-diary-realtime';

describe('SharedDiaryRealtime1791936000000', () => {
  const queryRunner = { query: jest.fn() } as unknown as QueryRunner;
  const sql = () => (queryRunner.query as jest.Mock).mock.calls[0][0] as string;

  beforeEach(() => jest.clearAllMocks());

  it('announces a change of an entry other members see, in a diary with an active co-writer, at commit', async () => {
    await new SharedDiaryRealtime1791936000000().up(queryRunner);

    expect(queryRunner.query).toHaveBeenCalledTimes(1);
    expect(sql()).toContain("WHERE diary_id = diary AND role = 'coWriter' AND status = 'active'");
    expect(sql()).toContain("json_build_object('type', 'diaryEntries', 'diaryId', diary, 'authorId', author)");
    // Its diary before and after, never for a sealed or locked entry
    expect(sql()).toContain('PERFORM notify_shared_diary_entries(OLD.diary_id, OLD.user_id)');
    expect(sql()).toContain('PERFORM notify_shared_diary_entries(NEW.diary_id, NEW.user_id)');
    expect(sql()).toContain('NEW.sealed_until IS NULL AND NOT (NEW.is_locked OR NEW.diary_locked)');
    expect(sql()).toContain('CREATE CONSTRAINT TRIGGER trg_entries_shared_diary_realtime\n');
    expect(sql()).toContain('WHEN (OLD.* IS DISTINCT FROM NEW.*)');
    expect(sql()).toContain('DEFERRABLE INITIALLY DEFERRED');
  });

  it("announces a change of an entry's files and of an active membership", async () => {
    await new SharedDiaryRealtime1791936000000().up(queryRunner);

    expect(sql()).toContain('AFTER INSERT OR UPDATE OF entry_id, poster_filename OR DELETE ON attachments');
    expect(sql()).toContain("json_build_object('type', 'diaryMembers', 'diaryId', OLD.diary_id, 'userId', OLD.user_id)");
    expect(sql()).toContain("TG_OP <> 'DELETE' AND NEW.status = 'active'");
    expect(sql()).toContain('AFTER INSERT OR UPDATE OR DELETE ON diary_members');
  });

  it('drops the triggers and their functions on the way down', async () => {
    await new SharedDiaryRealtime1791936000000().down(queryRunner);

    for (const dropped of [
      'DROP TRIGGER IF EXISTS trg_diary_members_realtime ON diary_members',
      'DROP TRIGGER IF EXISTS trg_attachments_shared_diary_realtime ON attachments',
      'DROP TRIGGER IF EXISTS trg_entries_shared_diary_realtime_update ON entries',
      'DROP TRIGGER IF EXISTS trg_entries_shared_diary_realtime ON entries',
      'DROP FUNCTION IF EXISTS notify_shared_diary_entries(integer, integer)',
    ]) {
      expect(sql()).toContain(dropped);
    }
  });
});

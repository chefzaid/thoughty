import { sharedListScopeSql, sharedReadableEntrySql } from './shared-diary-access.sql';

describe('shared diary access SQL and entries in several diaries (ADR 0027)', () => {
  it('reads another member’s entry shown in a member diary, under the same guards', () => {
    const sql = sharedReadableEntrySql('e', ':userId');
    expect(sql).toContain('FROM entry_diaries sre WHERE sre.entry_id = e.id');
    expect(sql).toContain('e.sealed_until IS NULL');
    expect(sql).toContain('NOT (e.is_locked OR e.diary_locked)');
    expect(sql).toContain('FROM user_blocks sdb');
  });

  it('holds the entries shown in the diaries shared with the reader in a journal-wide read', () => {
    const sql = sharedListScopeSql('e', ':userId', ':ids');
    expect(sql).toContain('sle.diary_id = ANY(CAST(:ids AS integer[]))');
    expect(sql.match(/e\.sealed_until IS NULL/g)).toHaveLength(2);
  });
});

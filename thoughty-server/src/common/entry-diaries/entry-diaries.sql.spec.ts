import { entryDiaryIdsSql, entryInDiarySql, entryInDiaryWhere, shownInDiariesSql } from './entry-diaries.sql';

describe('entry diaries SQL', () => {
  it('finds the entries homed in a diary or shown there, while neither diary is locked', () => {
    const sql = entryInDiarySql('e', ':diaryId');
    expect(sql).toContain('e.diary_id = :diaryId OR EXISTS');
    expect(sql).toContain('ied.diary_id = :diaryId');
    expect(sql).toContain('NOT e.diary_locked AND NOT idd.is_locked AND ied.entry_id = e.id');
  });

  it('lists every diary of an entry for a lateral join', () => {
    expect(entryDiaryIdsSql('e')).toMatch(/^SELECT e\.diary_id\s+UNION\s+SELECT sed\.diary_id FROM entry_diaries sed/);
  });

  it('finds the entries shown in the diaries shared with a reader', () => {
    expect(shownInDiariesSql('e', ':ids')).toContain('sle.diary_id = ANY(CAST(:ids AS integer[])) AND NOT e.diary_locked');
  });

  it('narrows find options to a diary, or not at all', () => {
    expect(entryInDiaryWhere(undefined)).toEqual({});
    expect(entryInDiaryWhere(null)).toEqual({});
    const { id } = entryInDiaryWhere(4);
    expect(id).toMatchObject({ _type: 'raw', _objectLiteralParameters: { inDiaryId: 4 } });
    expect((id as unknown as { _getSql: (alias: string) => string })._getSql('"Entry"."id"')).toContain(
      '"Entry"."id" IN (SELECT ide.id FROM entries ide WHERE (ide.diary_id = :inDiaryId OR EXISTS',
    );
  });
});

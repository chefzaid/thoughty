import { EntryDiariesService } from './entry-diaries.service';

type Target = { id: number; locked?: boolean; memoir?: boolean; shared?: boolean };

/** Imported entries shown again in the other diaries their file named (ADR 0027). */
describe('EntryDiariesService.linkImported', () => {
  let targets: Target[];
  let memoir: number[];
  let query: jest.Mock;
  let service: EntryDiariesService;

  beforeEach(() => {
    // 1 home, 2 and 3 the writer's, 4 locked, 5 the memoir's, 6 shared; 99 is not one they may write in
    targets = [{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4, locked: true }, { id: 5, memoir: true }, { id: 6, shared: true }, { id: 9, locked: true }];
    memoir = [];
    query = jest.fn(async (sql: string, parameters: unknown[] = []) => {
      if (sql.includes('FROM diaries d')) {
        const asked = parameters[1] as number[];
        return targets.filter((target) => asked.includes(target.id)).map((target) => ({
          id: target.id, locked: Boolean(target.locked), memoir: Boolean(target.memoir), shared: Boolean(target.shared),
        }));
      }
      if (sql.includes('FROM memoir_programs')) return memoir.map((diaryId) => ({ diary_id: diaryId }));
      return [];
    });
    const dataSource = { query, manager: { query } };
    service = new EntryDiariesService(dataSource as never, { enabled: jest.fn().mockResolvedValue(true) } as never);
  });

  const inserted = () => query.mock.calls.find(([sql]) => String(sql).startsWith('INSERT INTO entry_diaries'))?.[1];

  it('links each entry to the diaries it named, a shared one included, and counts every link the rules refuse', async () => {
    await expect(service.linkImported(7, [
      { entryId: 10, homeDiaryId: 1, diaryIds: [2, 6, 2] },
      // Its own home, a locked diary, the memoir's and a diary the writer may not write in
      { entryId: 11, homeDiaryId: 1, diaryIds: [1, 4, 5, 99, 3] },
      { entryId: 12, homeDiaryId: 1, diaryIds: [] },
    ])).resolves.toEqual({ linkedCount: 3, skippedCount: 4 });
    expect(inserted()).toEqual([[10, 10, 11], [2, 6, 3]]);
  });

  it('shows nothing of an entry whose home is locked or the memoir’s', async () => {
    memoir = [5];
    await expect(service.linkImported(7, [
      { entryId: 10, homeDiaryId: 9, diaryIds: [2] },
      { entryId: 11, homeDiaryId: 5, diaryIds: [2, 3] },
    ])).resolves.toEqual({ linkedCount: 0, skippedCount: 3 });
    expect(inserted()).toBeUndefined();
  });

  it('keeps to the limit of other diaries an entry may be in', async () => {
    targets = Array.from({ length: 12 }, (_, index) => ({ id: index + 20 }));
    const diaryIds = targets.map((target) => target.id);
    await expect(service.linkImported(7, [{ entryId: 10, homeDiaryId: null, diaryIds }])).resolves.toEqual({ linkedCount: 10, skippedCount: 2 });
    expect(inserted()?.[1]).toEqual(diaryIds.slice(0, 10));
  });

  it('reads nothing when no entry named another diary', async () => {
    await expect(service.linkImported(7, [{ entryId: 10, homeDiaryId: 1, diaryIds: [] }])).resolves.toEqual({ linkedCount: 0, skippedCount: 0 });
    expect(query).not.toHaveBeenCalled();
  });
});

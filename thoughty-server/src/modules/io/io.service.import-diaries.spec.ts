import { createIoServiceTestBed, mockDiary } from './io.test-helpers';

/** Importing a Thoughty file shows its entries again in the other diaries it names (`alsoIn`, ADR 0027). */
describe('IoService import of entries in several diaries', () => {
  let bed: Awaited<ReturnType<typeof createIoServiceTestBed>>;

  beforeEach(async () => {
    bed = await createIoServiceTestBed();
    bed.settingRepository.find.mockResolvedValue([]);
    bed.entryRepository.count.mockResolvedValue(0);
    bed.entryRepository.createQueryBuilder().getMany.mockResolvedValue([]);
    bed.diaryRepository.findOne.mockResolvedValue(mockDiary);
    bed.diaryRepository.find.mockResolvedValue([mockDiary, { id: 3, name: 'Family' }]);
    bed.entryRepository.save.mockImplementation(async (entry: { content: string }) => ({ id: entry.content === 'Coast' ? 21 : 22 }));
  });

  const file = (entries: Record<string, unknown>[]) => JSON.stringify({ entries });

  it('links each entry to the writer’s diaries of those names, creating the missing ones, and says so', async () => {
    const result = await bed.service.import(1, {
      content: file([
        { date: '2026-10-27', content: 'Coast', alsoIn: ['family', 'Notes'] },
        { date: '2026-10-28', content: 'Home', alsoIn: ['Notes'] },
        { date: '2026-10-29', content: 'Alone' },
      ]),
    });

    expect(bed.diariesService.create).toHaveBeenCalledTimes(1);
    expect(bed.diariesService.create).toHaveBeenCalledWith(1, { name: 'Notes', visibility: 'private' });
    expect(bed.entryDiaries.linkImported).toHaveBeenCalledWith(1, [
      { entryId: 21, homeDiaryId: mockDiary.id, diaryIds: [3, 50] },
      { entryId: 22, homeDiaryId: mockDiary.id, diaryIds: [50] },
    ]);
    expect(result).toEqual(expect.objectContaining({ importedCount: 3, alsoInLinkedCount: 3, alsoInSkippedCount: 0, createdDiaries: ['Notes'] }));
  });

  it('counts the links the rules leave out', async () => {
    bed.entryDiaries.linkImported.mockResolvedValueOnce({ linkedCount: 0, skippedCount: 1 });

    const result = await bed.service.import(1, { content: file([{ date: '2026-10-27', content: 'Coast', alsoIn: ['Test Diary'] }]) });

    expect(bed.diariesService.create).not.toHaveBeenCalled();
    expect(result).toEqual(expect.objectContaining({ alsoInLinkedCount: 0, alsoInSkippedCount: 1, createdDiaries: [] }));
  });

  it('creates no diary for an entry skipped as a duplicate', async () => {
    bed.entryRepository.createQueryBuilder().getMany.mockResolvedValue([{ date: '2026-10-27', content: 'Coast' }]);

    const result = await bed.service.import(1, { content: file([{ date: '2026-10-27', content: 'Coast', alsoIn: ['Notes'] }]) });

    expect(bed.diariesService.create).not.toHaveBeenCalled();
    expect(bed.entryDiaries.linkImported).toHaveBeenCalledWith(1, []);
    expect(result).toEqual(expect.objectContaining({ importedCount: 0, skippedCount: 1, alsoInLinkedCount: 0, createdDiaries: [] }));
  });

  it('reads no diary when the file names no other diary', async () => {
    await bed.service.import(1, { content: file([{ date: '2026-10-27', content: 'Coast' }]) });

    expect(bed.diaryRepository.query).not.toHaveBeenCalled();
    expect(bed.diariesService.create).not.toHaveBeenCalled();
  });
});

import { createIoServiceTestBed, mockDiary } from './io.test-helpers';

/**
 * Exports of a shared diary (ADR 0026, slice 4): its owner exports it whole from the export page, each entry naming its
 * writer and without another member's place, in every format; cloud sync and every other export read the writer's
 * own entries, a co-writer's of a diary shared with them included.
 */
describe('IoService exports of a shared diary', () => {
  const entry = (id: number, userId: number, username: string, extra: Record<string, unknown> = {}) => ({
    id,
    userId,
    diaryId: 9,
    date: '2024-01-15',
    index: id,
    tags: ['kite'],
    content: `Entry by ${username}`,
    visibility: 'private',
    format: 'plain',
    locationName: 'Annecy',
    latitude: 45.9,
    longitude: 6.1,
    byFormerMember: false,
    user: { username },
    ...extra,
  });
  const entries = [entry(1, 1, 'ana'), entry(2, 2, 'ben'), entry(3, 1, 'ana', { byFormerMember: true, formerAuthor: null })];

  const bed = async () => {
    const built = await createIoServiceTestBed();
    built.settingRepository.find.mockResolvedValue([]);
    built.diaryRepository.findOne.mockResolvedValue({ ...mockDiary, id: 9, name: 'Family' });
    built.sharedDiaries.ownedSharedDiaryIds.mockResolvedValue([9]);
    const qb = built.entryRepository.createQueryBuilder() as Record<string, jest.Mock>;
    qb.leftJoin = jest.fn().mockReturnThis();
    qb.addSelect = jest.fn().mockReturnThis();
    qb.getMany.mockResolvedValue(entries);
    return { ...built, qb };
  };

  it('reads every member’s entries for the owner’s export page, naming each writer and keeping only the owner’s places', async () => {
    const { service, qb } = await bed();

    const json = JSON.parse(String((await service.export(1, 9, false, 'json', '2026-12-01', true, true)).content)) as {
      entries: Array<{ author?: string; location?: unknown }>;
    };

    expect(qb.where).toHaveBeenCalledWith(expect.stringContaining(':sharedDiaryIds'), { userId: 1, sharedDiaryIds: [9] });
    expect(qb.leftJoin).toHaveBeenCalledWith('e.user', 'au');
    expect(json.entries.map((exported) => exported.author)).toEqual(['ana', 'ben', 'a former member']);
    expect(json.entries.map((exported) => Boolean(exported.location))).toEqual([true, false, true]);
  });

  it('names the writer in every text format and reading copy, and in the writer’s language', async () => {
    const { service, configService } = await bed();

    const csv = String((await service.export(1, 9, false, 'csv', '2026-12-01', false, true)).content);
    expect(csv.split('\r\n')[0]).toContain('diary,author,tags');
    expect(csv).toContain(',ben,kite,');
    expect(String((await service.export(1, 9, false, 'md', '2026-12-01', false, true)).content)).toContain('**Author:** ben');
    expect(String((await service.export(1, 9, false, 'txt', '2026-12-01', false, true)).content)).toContain('--{author:ben}');
    expect(String((await service.export(1, 9, false, 'html', '2026-12-01', false, true)).content)).toContain('Written by ben');

    configService.getConfig.mockResolvedValue({ language: 'fr' });
    expect(String((await service.export(1, 9, false, 'md', '2026-12-01', false, true)).content)).toContain('**Author:** un ancien membre');
  });

  it('reads the writer’s own entries for cloud sync, which names no one', async () => {
    const { service, qb } = await bed();
    qb.getMany.mockResolvedValue([entries[0]]);

    const json = String((await service.export(1, 9, false, 'json', '2026-12-01')).content);

    expect(qb.where).toHaveBeenCalledWith('e.user_id = :userId', { userId: 1, sharedDiaryIds: [] });
    expect(qb.leftJoin).not.toHaveBeenCalled();
    expect(json).not.toContain('author');
  });

  it('names a diary shared with the writer in their own export, and in an export of all their diaries', async () => {
    const { service, diaryRepository, qb } = await bed();
    qb.getMany.mockResolvedValue([entries[1]]);

    expect((await service.export(2, 9, false, 'json', '2026-12-01')).filename).toBe('thoughty_Family_2026-12-01.json');
    diaryRepository.find.mockResolvedValue([{ id: 9, name: 'Family' }]);
    const all = String((await service.export(2, undefined, false, 'json', '2026-12-01')).content);
    expect(all).toContain('"diary": "Family"');
    expect(diaryRepository.query).toHaveBeenCalledWith(expect.stringContaining('diary_members'), [2]);
  });
});

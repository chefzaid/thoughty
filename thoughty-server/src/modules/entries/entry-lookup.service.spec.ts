import { entryInDiarySql } from '@/common/entry-diaries';
import { NotFoundException } from '@nestjs/common';
import { EntryLookupService } from './entry-lookup.service';
import { createQueryBuilder } from './entries-query.test-helpers';
import { sharedDiaryAccessStub } from '@/modules/shared-diaries/shared-diaries.test-helpers';

describe('EntryLookupService', () => {
  let service: EntryLookupService;
  let entryRepository: Record<string, jest.Mock>;
  let entrySearch: { prepare: jest.Mock };

  let sharedDiaries: ReturnType<typeof sharedDiaryAccessStub>;

  beforeEach(() => {
    entryRepository = {
      createQueryBuilder: jest.fn(),
      findOne: jest.fn(),
    };

    entrySearch = { prepare: jest.fn().mockResolvedValue({ kind: 'literal', text: 'walk' }) };
    sharedDiaries = sharedDiaryAccessStub();
    service = new EntryLookupService(entryRepository as never, entrySearch as never, sharedDiaries as never);
  });

  it('finds another member’s entry of a shared diary by its id, or by its date and number with its writer', async () => {
    sharedDiaries.shared.push(9);
    const memberEntry = { id: 7, userId: 3, diaryId: 9 };
    const qb = createQueryBuilder({ getOne: jest.fn().mockResolvedValue(memberEntry) });
    entryRepository.createQueryBuilder.mockReturnValue(qb);

    await expect(service.getEntryByDate(1, { id: 7 })).resolves.toEqual({ found: true, entry: memberEntry, entryId: 7, sharedDiaryIds: [9] });
    expect(qb.where).toHaveBeenCalledWith(expect.stringContaining('ANY(CAST(:sharedDiaryIds'), { userId: 1, sharedDiaryIds: [9] });
    expect(qb.andWhere).toHaveBeenCalledWith('e.id = :id', { id: 7 });
    expect(qb.addSelect).toHaveBeenCalledWith(['au.id', 'au.username', 'au.avatarUrl', 'fa.id', 'fa.username', 'fa.avatarUrl']);

    // Each writer numbers their own entries: with a writer, theirs; without, the reader's own
    await service.getEntryByDate(1, { date: '2024-01-15', index: 2, author: 'ben' });
    expect(qb.andWhere).toHaveBeenCalledWith('e.date = :date AND e.index = :index', { date: '2024-01-15', index: 2 });
    expect(qb.andWhere).toHaveBeenCalledWith('au.username = :author', { author: 'ben' });
    await service.getEntryByDate(1, { date: '2024-01-15', index: 1 });
    expect(qb.andWhere).toHaveBeenCalledWith('e.user_id = :userId');

    qb.getOne.mockResolvedValueOnce({ id: 8, userId: 1, diaryId: 2 });
    await expect(service.getEntryByDate(1, { id: 8 })).resolves.toMatchObject({ found: true, sharedDiaryIds: [9] });
    // Read with the other diaries it is shown in, which say how it is answered (ADR 0027)
    expect(qb.leftJoinAndSelect).toHaveBeenCalledWith('e.extraDiaries', 'xd');
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('returns available years and months without selecting an entry when year is missing', async () => {
    const yearsQb = createQueryBuilder({
      getRawMany: jest.fn().mockResolvedValue([{ year: '2024' }, { year: '2023' }]),
    });
    const monthsQb = createQueryBuilder({
      getRawMany: jest.fn().mockResolvedValue([{ month: '2024-01' }]),
    });
    entryRepository.createQueryBuilder.mockReturnValueOnce(yearsQb).mockReturnValueOnce(monthsQb);

    await expect(service.getFirstEntry(1, {})).resolves.toEqual({
      found: false,
      years: [2024, 2023],
      months: ['2024-01'],
    });
  });

  it('finds the first entry of a month among the journal filters', async () => {
    const yearsQb = createQueryBuilder({ getRawMany: jest.fn().mockResolvedValue([{ year: '2024' }]) });
    const monthsQb = createQueryBuilder({
      getRawMany: jest.fn().mockResolvedValue([{ month: '2024-01' }, { month: '2024-02' }]),
    });
    const firstIdQb = createQueryBuilder({ getRawOne: jest.fn().mockResolvedValue({ e_id: 44 }) });
    entryRepository.createQueryBuilder
      .mockReturnValueOnce(yearsQb)
      .mockReturnValueOnce(monthsQb)
      .mockReturnValueOnce(firstIdQb);

    const result = await service.getFirstEntry(5, { year: 2024, month: 2, diaryId: 3, search: 'walk' });

    expect(entrySearch.prepare).toHaveBeenCalledWith('walk');
    expect(firstIdQb.orderBy).toHaveBeenCalledWith('e.date', 'ASC');
    expect(firstIdQb.andWhere).toHaveBeenCalledWith(entryInDiarySql('e', ':diaryId'), { diaryId: 3 });
    expect(firstIdQb.andWhere).toHaveBeenCalledWith('e.date >= :monthStart AND e.date < :nextMonthStart', {
      monthStart: '2024-02-01',
      nextMonthStart: '2024-03-01',
    });
    expect(result).toEqual({ found: true, entryId: 44, years: [2024], months: ['2024-01', '2024-02'] });
  });

  it('finds the first entry of a year, or none when the filters leave every entry of it out', async () => {
    const lists = () => [
      createQueryBuilder({ getRawMany: jest.fn().mockResolvedValue([{ year: '2024' }]) }),
      createQueryBuilder({ getRawMany: jest.fn().mockResolvedValue([{ month: '2024-01' }]) }),
    ];
    const firstIdQb = createQueryBuilder({ getRawOne: jest.fn().mockResolvedValue(undefined) });
    entryRepository.createQueryBuilder.mockReturnValueOnce(lists()[0]).mockReturnValueOnce(lists()[1]).mockReturnValueOnce(firstIdQb);

    await expect(service.getFirstEntry(5, { year: 2024, favorites: true })).resolves.toEqual({
      found: false,
      years: [2024],
      months: ['2024-01'],
    });
    expect(entrySearch.prepare).not.toHaveBeenCalled();
    expect(firstIdQb.andWhere).toHaveBeenCalledWith('EXTRACT(YEAR FROM e.date) = :year', { year: 2024 });
    expect(firstIdQb.andWhere).toHaveBeenCalledWith('e.is_favorite = true');
  });

  it('returns validation and not-found errors when navigating by date without a match', async () => {
    await expect(service.getEntryByDate(1, { index: 1 })).resolves.toEqual({
      found: false,
      error: 'Date is required',
    });

    entryRepository.createQueryBuilder.mockReturnValue(createQueryBuilder({ getOne: jest.fn().mockResolvedValue(null) }));
    await expect(service.getEntryByDate(1, { date: '2024-01-10', index: 2 })).resolves.toEqual({
      found: false,
      error: 'Entry not found',
    });
  });

  it('returns exact backlinks for the target entry date and index', async () => {
    const targetQb = createQueryBuilder({ getOne: jest.fn().mockResolvedValue({ id: 7, userId: 3, date: '2024-01-20', index: 2, user: { username: 'ana' } }) });
    const matchingEntry = {
      id: 12,
      userId: 3,
      date: '2024-02-01',
      index: 1,
      tags: ['research'],
      content: 'This references [[2024-01-20#2]] directly.',
      format: 'markdown',
      visibility: 'private',
      isFavorite: false,
      isArchived: false,
      isPinned: false,
      diary: { name: 'Work', icon: 'W', color: '#123456' },
    };
    const legacyMatch = {
      ...matchingEntry,
      id: 13,
      content: 'Legacy reference entry (2024-01-20--2).',
    };
    const wrongIndex = {
      ...matchingEntry,
      id: 14,
      content: 'This references [[2024-01-20]] only.',
    };
    const backlinksQb = createQueryBuilder({
      getMany: jest.fn().mockResolvedValue([matchingEntry, legacyMatch, wrongIndex]),
    });
    entryRepository.createQueryBuilder.mockReturnValueOnce(targetQb).mockReturnValue(backlinksQb);

    const result = await service.getBacklinks(3, 7);

    expect(targetQb.andWhere).toHaveBeenCalledWith('e.user_id = :userId', { userId: 3 });
    expect(backlinksQb.andWhere).toHaveBeenCalledWith('e.id != :entryId', { entryId: 7 });
    expect(backlinksQb.andWhere).toHaveBeenCalledWith('e.content ILIKE :targetDate', {
      targetDate: '%2024-01-20%',
    });
    expect(result).toEqual({
      backlinks: [
        {
          id: 12,
          date: '2024-02-01',
          index: 1,
          title: null,
          time_of_day: null,
          tags: ['research'],
          content: 'This references [[2024-01-20#2]] directly.',
          format: 'markdown',
          visibility: 'private',
          is_favorite: false,
          is_archived: false,
          is_pinned: false,
          diary_name: 'Work',
          diary_icon: 'W',
          diary_color: '#123456',
        },
        {
          id: 13,
          date: '2024-02-01',
          index: 1,
          title: null,
          time_of_day: null,
          tags: ['research'],
          content: 'Legacy reference entry (2024-01-20--2).',
          format: 'markdown',
          visibility: 'private',
          is_favorite: false,
          is_archived: false,
          is_pinned: false,
          diary_name: 'Work',
          diary_icon: 'W',
          diary_color: '#123456',
        },
      ],
    });
  });

  it('finds the links to another member’s entry: theirs without a name, anyone’s naming them', async () => {
    sharedDiaries.shared.push(9);
    const target = { id: 7, userId: 6, diaryId: 9, date: '2024-01-20', index: 1, user: { id: 6, username: 'Ben' } };
    const candidate = (id: number, userId: number, content: string) => ({
      id, userId, diaryId: 9, date: '2024-02-01', index: 1, tags: [], content, format: 'plain', visibility: 'private',
      isFavorite: false, isArchived: false, isPinned: false, diary: { name: 'Family', icon: 'F', color: null },
      user: { id: userId, username: userId === 6 ? 'Ben' : 'ana', avatarUrl: null },
    });
    const candidates = [
      candidate(11, 6, 'See [[2024-01-20]]'),
      candidate(12, 3, 'Ben wrote [[2024-01-20@ben]]'),
      // The reader's own unnamed link names the reader's own entry of that day, not Ben's
      candidate(13, 3, 'Mine: [[2024-01-20]]'),
      candidate(14, 3, 'Someone else: [[2024-01-20@cy]]'),
    ];
    entryRepository.createQueryBuilder
      .mockReturnValueOnce(createQueryBuilder({ getOne: jest.fn().mockResolvedValue(target) }))
      .mockReturnValue(createQueryBuilder({ getMany: jest.fn().mockResolvedValue(candidates) }));

    const { backlinks } = await service.getBacklinks(3, 7);

    expect(backlinks.map((link) => [link.id, link.author?.username, link.author?.you])).toEqual([
      [11, 'Ben', false],
      [12, 'ana', true],
    ]);
  });

  it('throws when fetching backlinks for a missing entry', async () => {
    entryRepository.createQueryBuilder.mockReturnValue(createQueryBuilder({ getOne: jest.fn().mockResolvedValue(null) }));

    await expect(service.getBacklinks(3, 999)).rejects.toThrow(NotFoundException);
  });
});

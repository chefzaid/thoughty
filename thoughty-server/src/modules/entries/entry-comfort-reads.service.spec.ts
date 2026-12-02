import { sharedDiaryAccessStub } from '@/modules/shared-diaries/shared-diaries.test-helpers';
import { EntryComfortReadsService, GRATITUDE_TAGS } from './entry-comfort-reads.service';
import { createQueryBuilder } from './entries-query.test-helpers';

describe('EntryComfortReadsService', () => {
  let qb: ReturnType<typeof createQueryBuilder>;
  let service: EntryComfortReadsService;
  let sharedDiaries: ReturnType<typeof sharedDiaryAccessStub>;

  beforeEach(() => {
    qb = createQueryBuilder();
    qb.getRawMany!.mockResolvedValue([]);
    sharedDiaries = sharedDiaryAccessStub();
    service = new EntryComfortReadsService({ createQueryBuilder: jest.fn(() => qb) } as never, sharedDiaries as never);
  });

  it("picks up to three of the writer's unsealed favorite or gratitude entries at random", async () => {
    qb.getRawMany!.mockResolvedValue([
      { id: '12', user_id: '4', date: '2025-06-14', index: '2', title: 'The lake', content_start: '**We swam** before anyone was up.' },
      { id: 7, user_id: 4, date: '2024-01-03', index: 1, title: null, content_start: null },
    ]);

    await expect(service.pick(4, {})).resolves.toEqual({
      entries: [
        { id: 12, date: '2025-06-14', index: 2, title: 'The lake', excerpt: 'We swam before anyone was up.' },
        { id: 7, date: '2024-01-03', index: 1, title: null, excerpt: '' },
      ],
    });

    expect(qb.where).toHaveBeenCalledWith('e.user_id = :userId', { userId: 4, sharedDiaryIds: [] });
    expect(qb.andWhere).toHaveBeenCalledWith('e.sealed_until IS NULL');
    expect(qb.andWhere).toHaveBeenCalledWith(
      '(e.is_favorite = true OR EXISTS (SELECT 1 FROM unnest(e.tags) AS tag WHERE lower(tag) IN (:...gratitudeTags)))',
      { gratitudeTags: GRATITUDE_TAGS },
    );
    expect(qb.andWhere).not.toHaveBeenCalledWith('e.id <> :excludeId', expect.anything());
    expect(qb.orderBy).toHaveBeenCalledWith('RANDOM()');
    expect(qb.limit).toHaveBeenCalledWith(3);
  });

  it('leaves out the entry just written', async () => {
    await expect(service.pick(4, { excludeId: 9 })).resolves.toEqual({ entries: [] });
    expect(qb.andWhere).toHaveBeenCalledWith('e.id <> :excludeId', { excludeId: 9 });
  });

  it('cuts a long text into a short excerpt at a word', async () => {
    const words = Array.from({ length: 60 }, (_, index) => `word${index}`).join(' ');
    qb.getRawMany!.mockResolvedValue([{ id: 1, date: '2024-01-01', index: 1, title: null, content_start: words }]);

    const [entry] = (await service.pick(4, {})).entries;
    expect(entry!.excerpt.length).toBeLessThanOrEqual(141);
    expect(entry!.excerpt.endsWith('…')).toBe(true);
    expect(words.startsWith(entry!.excerpt.slice(0, -1))).toBe(true);
  });

  it('offers the other members’ entries of the diaries shared with the writer, each saying who wrote it', async () => {
    sharedDiaries.shared.push(5);
    const row = { date: '2025-06-14', index: 1, title: null, content_start: 'Thanks', former_id: null, former_username: null, former_avatar: null };
    qb.getRawMany!.mockResolvedValue([
      { ...row, id: 1, diary_id: 5, user_id: 3, by_former_member: false, author_username: 'ben', author_avatar: '/a.png' },
      { ...row, id: 2, diary_id: 5, user_id: 4, by_former_member: false, author_username: 'me', author_avatar: null },
      { ...row, id: 3, diary_id: 1, user_id: 4, by_former_member: false, author_username: 'me', author_avatar: null },
      { ...row, id: 4, diary_id: 1, user_id: 4, by_former_member: true, author_username: 'me', author_avatar: null, former_id: 8, former_username: 'cleo' },
    ]);

    const { entries } = await service.pick(4, {});

    expect(qb.where).toHaveBeenCalledWith(expect.stringContaining('ANY(CAST(:sharedDiaryIds'), { userId: 4, sharedDiaryIds: [5] });
    expect(entries.map((entry) => entry.author)).toEqual([
      { id: 3, username: 'ben', avatarUrl: '/a.png', you: false, formerMember: false },
      { id: 4, username: 'me', avatarUrl: null, you: true, formerMember: false },
      undefined,
      { id: 8, username: 'cleo', avatarUrl: null, you: false, formerMember: true },
    ]);
  });
});

import { NotFoundException } from '@nestjs/common';
import { expectApiError } from '@/common/errors/api-error.test-helpers';
import { Diary, Entry } from '@/database/entities';
import { purgeDateFor, RecycleBinService } from './recycle-bin.service';

type QueryBuilderMock = Record<string, jest.Mock>;

/** A query builder whose chained calls return itself and whose terminal calls resolve `result`. */
function queryBuilder(result: { many?: unknown[]; count?: number; raw?: unknown[] } = {}): QueryBuilderMock {
  const qb: QueryBuilderMock = {};
  for (const method of ['withDeleted', 'leftJoin', 'leftJoinAndSelect', 'select', 'addSelect', 'where', 'andWhere', 'orderBy', 'addOrderBy', 'skip', 'take', 'limit', 'groupBy', 'setLock', 'setOnLocked']) {
    qb[method] = jest.fn().mockReturnValue(qb);
  }
  qb.getManyAndCount = jest.fn().mockResolvedValue([result.many ?? [], result.count ?? 0]);
  qb.getMany = jest.fn().mockResolvedValue(result.many ?? []);
  qb.getRawMany = jest.fn().mockResolvedValue(result.raw ?? []);
  return qb;
}

const trashed = (overrides: Partial<Entry> = {}): Entry => ({
  id: 12,
  userId: 7,
  diaryId: 2,
  date: '2026-10-20',
  index: 2,
  tags: ['walks'],
  content: 'By the river',
  format: 'plain',
  visibility: 'private',
  moderationStatus: 'visible',
  isFavorite: false,
  isArchived: false,
  isPinned: false,
  importRef: null,
  createdAt: new Date('2026-10-20T08:00:00Z'),
  deletedAt: new Date('2026-10-22T08:30:00Z'),
  ...overrides,
} as Entry);

describe('RecycleBinService', () => {
  let entryRepository: Record<string, jest.Mock>;
  let attachmentRepository: Record<string, jest.Mock>;
  let managerEntries: Record<string, jest.Mock>;
  let manager: Record<string, jest.Mock>;
  let dataSource: { transaction: jest.Mock };
  let attachmentsService: { removeStoredFiles: jest.Mock };
  let configService: { getConfig: jest.Mock };
  let sharedDiaries: { entryScope: jest.Mock };
  let service: RecycleBinService;

  beforeEach(() => {
    entryRepository = { createQueryBuilder: jest.fn() };
    attachmentRepository = { createQueryBuilder: jest.fn().mockReturnValue(queryBuilder()) };
    managerEntries = {
      createQueryBuilder: jest.fn(),
      find: jest.fn().mockResolvedValue([]),
      count: jest.fn().mockResolvedValue(0),
      update: jest.fn().mockResolvedValue({ affected: 1 }),
      increment: jest.fn().mockResolvedValue({ affected: 1 }),
    };
    manager = {
      getRepository: jest.fn().mockReturnValue(managerEntries),
      find: jest.fn(async (target: unknown) => (target === Diary
        ? [{ id: 1, isDefault: true }, { id: 2, isDefault: false }]
        : [])),
      delete: jest.fn().mockResolvedValue({ affected: 1 }),
      query: jest.fn().mockResolvedValue([]),
    };
    dataSource = { transaction: jest.fn(async (work: (value: typeof manager) => unknown) => work(manager)) };
    attachmentsService = { removeStoredFiles: jest.fn().mockResolvedValue(undefined) };
    configService = { getConfig: jest.fn().mockResolvedValue({ maxPinnedEntries: '3' }) };
    // Shared diaries off: the bin holds the writer's own entries
    sharedDiaries = { entryScope: jest.fn(async (alias: string, reader: string) => `${alias}.user_id = ${reader}`) };
    service = new RecycleBinService(
      dataSource as never,
      entryRepository as never,
      attachmentRepository as never,
      attachmentsService as never,
      configService as never,
      sharedDiaries as never,
    );
  });

  describe('list', () => {
    it('says who wrote another member’s entry of a shared diary', async () => {
      entryRepository.createQueryBuilder.mockReturnValue(queryBuilder({
        many: [trashed({ userId: 8, deletedAt: new Date('2026-10-22T08:00:00Z'), user: { id: 8, username: 'ben', avatarUrl: null } as never })],
        count: 1,
      }));

      const page = await service.list(7);

      expect(page.entries[0].author).toEqual({ id: 8, username: 'ben', avatarUrl: null, you: false, formerMember: false });
    });

    it('pages the writer’s trashed entries, newest deletion first, with their diary, files, and purge date', async () => {
      const qb = queryBuilder({
        many: [
          trashed({ diary: { id: 2, name: 'Travel', icon: '🧭', color: '#2A9D8F' } as Diary }),
          trashed({ id: 13, diaryId: 99, diary: null }),
        ],
        count: 25,
      });
      entryRepository.createQueryBuilder.mockReturnValue(qb);
      attachmentRepository.createQueryBuilder.mockReturnValue(queryBuilder({ raw: [{ entryId: '12', count: '2' }] }));

      const result = await service.list(7, 2, 20);

      expect(qb.withDeleted).toHaveBeenCalled();
      expect(qb.where).toHaveBeenCalledWith('e.user_id = :userId', { userId: 7 });
      expect(qb.andWhere).toHaveBeenCalledWith('e.deleted_at IS NOT NULL');
      expect(qb.orderBy).toHaveBeenCalledWith('e.deletedAt', 'DESC');
      expect(qb.skip).toHaveBeenCalledWith(20);
      expect(result).toEqual({
        entries: [
          expect.objectContaining({
            id: 12,
            diaryId: 2,
            diaryName: 'Travel',
            diaryIcon: '🧭',
            diaryColor: '#2A9D8F',
            attachmentCount: 2,
            deletedAt: '2026-10-22T08:30:00.000Z',
            purgeAt: '2026-11-21T08:30:00.000Z',
          }),
          expect.objectContaining({ id: 13, diaryId: null, diaryName: null, attachmentCount: 0 }),
        ],
        total: 25,
        page: 2,
        totalPages: 2,
        retentionDays: 30,
      });
    });

    it('shows a sealed time capsule in the bin by its date and opening time only', async () => {
      const sealedUntil = new Date('2030-01-01T08:00:00Z');
      entryRepository.createQueryBuilder.mockReturnValue(queryBuilder({
        many: [trashed({ title: 'Dear future me', content: 'Secret', tags: ['future-self'], sealedUntil })],
        count: 1,
      }));
      attachmentRepository.createQueryBuilder.mockReturnValue(queryBuilder({ raw: [] }));

      const [entry] = (await service.list(7)).entries;

      expect(entry).toEqual(expect.objectContaining({ title: null, content: '', tags: [], sealedUntil: '2030-01-01T08:00:00.000Z' }));
    });

    it('reports one page for an empty bin without counting files', async () => {
      entryRepository.createQueryBuilder.mockReturnValue(queryBuilder());

      await expect(service.list(7)).resolves.toEqual(expect.objectContaining({ entries: [], total: 0, totalPages: 1 }));
      expect(attachmentRepository.createQueryBuilder).not.toHaveBeenCalled();
    });
  });

  describe('restore', () => {
    it('puts a shared diary’s entries back among each writer’s own entries of the day, in a diary shared with them', async () => {
      sharedDiaries.entryScope.mockResolvedValue('(shared scope)');
      manager.query.mockResolvedValue([{ diary_id: 9 }]);
      managerEntries.createQueryBuilder
        .mockReturnValueOnce(queryBuilder({ many: [trashed({ id: 12, diaryId: 9 }), trashed({ id: 20, userId: 8, diaryId: 9 })] }))
        .mockReturnValue(queryBuilder({ raw: [] }));

      await expect(service.restore(7, [12, 20])).resolves.toEqual({ success: true, restoredCount: 2, movedToDefaultCount: 0 });

      expect(managerEntries.createQueryBuilder.mock.results[0].value.where).toHaveBeenCalledWith('(shared scope)', { userId: 7 });
      expect(manager.query).toHaveBeenCalledWith(expect.stringContaining("FROM diary_members WHERE user_id = $1 AND status = 'active'"), [8]);
      expect(managerEntries.update.mock.calls.map(([criteria, values]) => [criteria.id, criteria.userId, values.diaryId])).toEqual([
        [12, 7, 9],
        [20, 8, 9],
      ]);
    });

    it('puts entries back at the end of their day, in order', async () => {
      const selection = queryBuilder({
        many: [trashed({ id: 12, index: 1 }), trashed({ id: 14, index: 3 }), trashed({ id: 15, date: '2026-10-21', index: 1 })],
      });
      managerEntries.createQueryBuilder
        .mockReturnValueOnce(selection)
        .mockReturnValueOnce(queryBuilder({ raw: [{ date: '2026-10-20', count: '2' }] }));

      await expect(service.restore(7, [12, 14, 15])).resolves.toEqual({
        success: true,
        restoredCount: 3,
        movedToDefaultCount: 0,
      });

      expect(selection.andWhere).toHaveBeenCalledWith('e.id IN (:...ids)', { ids: [12, 14, 15] });
      expect(selection.setLock).toHaveBeenCalledWith('pessimistic_write');
      const updates = managerEntries.update.mock.calls.map(([criteria, values]) => [criteria.id, values.index, values.deletedAt]);
      expect(updates).toEqual([[12, 3, null], [14, 4, null], [15, 1, null]]);
      expect(managerEntries.increment).not.toHaveBeenCalled();
    });

    it('puts entries back where they were in their day for an undo, moving the later entries down', async () => {
      managerEntries.createQueryBuilder
        .mockReturnValueOnce(queryBuilder({
          // Days of 1-3 entries became days of 1 and 0: positions 1 and 3, a 9 past the end, and a lone one
          many: [
            trashed({ id: 12, index: 1 }),
            trashed({ id: 14, index: 3 }),
            trashed({ id: 16, index: 9 }),
            trashed({ id: 15, date: '2026-10-21', index: 1 }),
          ],
        }))
        .mockReturnValueOnce(queryBuilder({ raw: [{ date: '2026-10-20', count: '1' }] }));

      await service.restore(7, [12, 14, 16, 15], { inPlace: true });

      const updates = managerEntries.update.mock.calls.map(([criteria, values]) => [criteria.id, values.index]);
      expect(updates).toEqual([[12, 1], [14, 3], [16, 4], [15, 1]]);
      expect(managerEntries.increment).toHaveBeenCalledTimes(1);
      expect(managerEntries.increment).toHaveBeenCalledWith(
        { userId: 7, date: '2026-10-20', deletedAt: expect.anything(), index: expect.objectContaining({ _type: 'moreThanOrEqual', _value: 1 }) },
        'index',
        1,
      );
    });

    it('sends entries of a missing diary to the default diary and drops import references taken again', async () => {
      managerEntries.createQueryBuilder
        .mockReturnValueOnce(queryBuilder({
          many: [
            trashed({ id: 12, diaryId: 99, importRef: 'dayone:a' }),
            trashed({ id: 13, diaryId: null, importRef: 'dayone:b' }),
            trashed({ id: 14, importRef: 'dayone:b' }),
          ],
        }))
        .mockReturnValueOnce(queryBuilder());
      managerEntries.find.mockResolvedValue([{ id: 30, importRef: 'dayone:a' }]);

      await expect(service.restore(7)).resolves.toEqual({ success: true, restoredCount: 3, movedToDefaultCount: 2 });

      const values = managerEntries.update.mock.calls.map(([, update]) => [update.diaryId, update.importRef]);
      expect(values).toEqual([[1, null], [1, 'dayone:b'], [2, null]]);
    });

    it('keeps restored entries pinned only while the pinned limit allows', async () => {
      managerEntries.createQueryBuilder
        .mockReturnValueOnce(queryBuilder({ many: [trashed({ id: 12, isPinned: true }), trashed({ id: 13, isPinned: true })] }))
        .mockReturnValueOnce(queryBuilder());
      managerEntries.count.mockResolvedValue(2);

      await service.restore(7);

      expect(managerEntries.update.mock.calls.map(([, update]) => update.isPinned)).toEqual([true, false]);
    });

    it('refuses when none of the entries are in the bin', async () => {
      managerEntries.createQueryBuilder.mockReturnValueOnce(queryBuilder());

      await expectApiError(service.restore(7, [40]), NotFoundException, 'RECYCLE_BIN_ENTRIES_NOT_FOUND');
      expect(managerEntries.update).not.toHaveBeenCalled();
    });
  });

  describe('deletePermanently', () => {
    it('deletes the chosen entries with their attachment rows, then their stored files', async () => {
      const selection = queryBuilder({ many: [{ id: 12 }, { id: 13 }] });
      managerEntries.createQueryBuilder.mockReturnValue(selection);
      manager.find.mockResolvedValue([{ id: 5, storedFilename: 'river.jpg' }, { id: 6, storedFilename: 'sea.mp4', posterFilename: 'sea.jpg' }]);

      await expect(service.deletePermanently(7, [12, 13])).resolves.toBe(2);

      expect(selection.where).toHaveBeenCalledWith('e.deleted_at IS NOT NULL');
      expect(selection.andWhere).toHaveBeenCalledWith('e.user_id = :userId', { userId: 7 });
      expect(selection.andWhere).toHaveBeenCalledWith('e.id IN (:...ids)', { ids: [12, 13] });
      expect(selection.setOnLocked).toHaveBeenCalledWith('skip_locked');
      expect(manager.delete).toHaveBeenCalledWith(Entry, { id: expect.anything() });
      expect(attachmentsService.removeStoredFiles).toHaveBeenCalledWith(['river.jpg', 'sea.mp4', 'sea.jpg']);
    });

    it('empties the whole bin, and refuses a selection that matches nothing', async () => {
      managerEntries.createQueryBuilder.mockReturnValue(queryBuilder());

      await expect(service.deletePermanently(7)).resolves.toBe(0);
      await expect(service.deletePermanently(7, [99])).rejects.toThrow(NotFoundException);
      expect(manager.delete).not.toHaveBeenCalled();
      expect(attachmentsService.removeStoredFiles).toHaveBeenCalledWith([]);
    });
  });

  describe('purgeExpired', () => {
    it('removes entries deleted more than 30 days ago in batches until none are left', async () => {
      const fullBatch = queryBuilder({ many: Array.from({ length: 100 }, (_, index) => ({ id: index + 1 })) });
      const lastBatch = queryBuilder({ many: [{ id: 101 }] });
      managerEntries.createQueryBuilder.mockReturnValueOnce(fullBatch).mockReturnValueOnce(lastBatch);
      const now = new Date('2026-11-30T12:00:00Z');

      await expect(service.purgeExpired(now)).resolves.toBe(101);

      expect(fullBatch.andWhere).toHaveBeenCalledWith('e.deleted_at <= :cutoff', { cutoff: new Date('2026-10-31T12:00:00Z') });
      expect(fullBatch.limit).toHaveBeenCalledWith(100);
      expect(manager.delete).toHaveBeenCalledTimes(2);
    });
  });

  it('dates the purge 30 days after the deletion', () => {
    expect(purgeDateFor(new Date('2026-10-22T08:30:00Z')).toISOString()).toBe('2026-11-21T08:30:00.000Z');
  });
});

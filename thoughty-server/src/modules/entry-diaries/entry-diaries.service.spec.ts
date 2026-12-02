import { BadRequestException, ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { ContentLockedException } from '@/common/content-lock';
import { asUnlocked } from '@/common/content-lock/content-lock.test-helpers';
import { expectApiError } from '@/common/errors/api-error.test-helpers';
import { EntryDiariesService } from './entry-diaries.service';

type Target = { id: number; locked?: boolean; memoir?: boolean; shared?: boolean };

/** An entry of writer 1, homed in diary 1, as the repository reads it. */
const entry = (extra: Record<string, unknown> = {}) => ({
  id: 10, userId: 1, diaryId: 1, diaryLocked: false, isLocked: false, sealedUntil: null, ...extra,
});

describe('EntryDiariesService', () => {
  let repository: { find: jest.Mock; findOne: jest.Mock };
  let manager: { query: jest.Mock };
  let dataSource: { getRepository: jest.Mock; query: jest.Mock; transaction: jest.Mock; manager: { query: jest.Mock } };
  let sharedDiaries: { enabled: jest.Mock; findMemberEntry: jest.Mock };
  let service: EntryDiariesService;
  let targets: Target[];
  let memoir: number[];
  let current: number[];

  /** Answers the service's SQL from the targets, the memoir and the current links set by each spec. */
  const answer = async (sql: string, parameters: unknown[] = []) => {
    if (sql.includes('FROM diaries d')) {
      const asked = parameters[1] as number[];
      return targets.filter((target) => asked.includes(target.id)).map((target) => ({
        id: target.id, locked: Boolean(target.locked), memoir: Boolean(target.memoir), shared: Boolean(target.shared),
      }));
    }
    if (sql.includes('FROM memoir_programs')) return memoir.map((diaryId) => ({ diary_id: diaryId }));
    if (sql.startsWith('SELECT diary_id FROM entry_diaries')) return current.map((diaryId) => ({ diary_id: diaryId }));
    if (sql.includes('GROUP BY entry_id')) return [{ entry_id: 11, count: 10, already: false }, { entry_id: 12, count: 1, already: true }];
    if (sql.startsWith('SELECT is_locked FROM diaries')) return [{ is_locked: parameters[0] === 9 }];
    if (sql.startsWith('DELETE FROM entry_diaries WHERE diary_id')) return [[], 2];
    return [];
  };

  beforeEach(() => {
    targets = [{ id: 2 }, { id: 3, shared: true }, { id: 4, locked: true }, { id: 5, memoir: true }];
    memoir = [];
    current = [];
    repository = { find: jest.fn(), findOne: jest.fn().mockResolvedValue(entry()) };
    manager = { query: jest.fn(answer) };
    dataSource = {
      getRepository: jest.fn(() => repository),
      query: jest.fn(answer),
      transaction: jest.fn(async (work: (m: unknown) => unknown) => work(manager)),
      manager,
    };
    sharedDiaries = { enabled: jest.fn().mockResolvedValue(true), findMemberEntry: jest.fn().mockResolvedValue(null) };
    service = new EntryDiariesService(dataSource as never, sharedDiaries as never);
  });

  describe('set', () => {
    it('shows the writer’s entry in exactly the diaries asked for, its home left out', async () => {
      current = [3, 7];

      await expect(service.set(1, 10, [3, 2, 1, 2])).resolves.toEqual([2, 3]);
      const statements = manager.query.mock.calls.map(([sql]) => sql as string);
      expect(statements.find((sql) => sql.startsWith('DELETE'))).toContain('NOT (diary_id = ANY($2::int[]))');
      expect(manager.query).toHaveBeenCalledWith(expect.stringContaining('INSERT INTO entry_diaries (entry_id, diary_id) SELECT $1::int, x'), [10, [2]]);
      // Only the diaries added are checked
      expect(manager.query).toHaveBeenCalledWith(expect.stringContaining('FROM diaries d'), [1, [2], true]);
    });

    it('answers another member’s entry as its writer’s alone, and any other as missing', async () => {
      repository.findOne.mockResolvedValue(null);
      await expectApiError(service.set(1, 10, []), NotFoundException, 'ENTRY_NOT_FOUND');
      sharedDiaries.findMemberEntry.mockResolvedValue(entry({ userId: 2 }));
      await expectApiError(service.set(1, 10, []), ForbiddenException, 'SHARED_DIARY_AUTHOR_ONLY');
    });

    it('refuses a locked entry until unlocked, more than ten other diaries, and a diary not the writer’s', async () => {
      repository.findOne.mockResolvedValue(entry({ isLocked: true }));
      await expectApiError(service.set(1, 10, [2]), ContentLockedException, 'CONTENT_LOCKED');
      repository.findOne.mockResolvedValue(entry());
      await expectApiError(service.set(1, 10, Array.from({ length: 11 }, (_, index) => index + 20)), BadRequestException, 'ENTRY_DIARIES_LIMIT');
      await expectApiError(service.set(1, 10, [99]), NotFoundException, 'DIARY_NOT_FOUND');
    });

    it('keeps locked diaries and the memoir to themselves', async () => {
      await expectApiError(service.set(1, 10, [4]), ConflictException, 'ENTRY_DIARIES_LOCKED');
      await expectApiError(service.set(1, 10, [5]), ConflictException, 'ENTRY_DIARIES_MEMOIR');
      // An entry of a locked diary, even unlocked
      repository.findOne.mockResolvedValue(entry({ diaryLocked: true }));
      await expectApiError(asUnlocked(1, () => service.set(1, 10, [2])), ConflictException, 'ENTRY_DIARIES_LOCKED');
      repository.findOne.mockResolvedValue(entry());
      memoir = [1];
      await expectApiError(service.set(1, 10, [2]), ConflictException, 'ENTRY_DIARIES_MEMOIR');
    });

    it('never sends a sealed entry to a shared diary, while its own diaries take it', async () => {
      repository.findOne.mockResolvedValue(entry({ sealedUntil: new Date('2030-01-01') }));
      await expectApiError(service.set(1, 10, [3]), ConflictException, 'ENTRY_DIARIES_LOCKED');
      await expect(service.set(1, 10, [2])).resolves.toEqual([2]);
    });

    it('reads no diary of another writer while shared diaries are off', async () => {
      sharedDiaries.enabled.mockResolvedValue(false);
      await service.set(1, 10, [2]);
      expect(manager.query).toHaveBeenCalledWith(expect.stringContaining('FROM diaries d'), [1, [2], false]);
    });
  });

  describe('a new entry', () => {
    it('checks its other diaries against its home before it is written, then shows it there', async () => {
      await expect(service.checkForNewEntry(1, 1, false, undefined)).resolves.toEqual([]);
      expect(dataSource.query).not.toHaveBeenCalled();
      await expect(service.checkForNewEntry(1, 1, false, [1, 2])).resolves.toEqual([2]);
      await expectApiError(service.checkForNewEntry(1, 1, true, [3]), ConflictException, 'ENTRY_DIARIES_LOCKED');
      await expectApiError(service.checkForNewEntry(1, 9, false, [2]), ConflictException, 'ENTRY_DIARIES_LOCKED');
      await expectApiError(service.checkForNewEntry(1, 1, false, Array.from({ length: 11 }, (_, index) => index + 20)), BadRequestException, 'ENTRY_DIARIES_LIMIT');

      manager.query.mockClear();
      await service.addToNewEntry(10, []);
      expect(manager.query).not.toHaveBeenCalled();
      await service.addToNewEntry(10, [2]);
      expect(manager.query).toHaveBeenCalledWith(expect.stringContaining('SELECT $1::int, x FROM unnest($2::int[])'), [10, [2]]);
    });
  });

  describe('bulk', () => {
    it('adds the entries that may go to the diary, and counts the others skipped', async () => {
      repository.find.mockResolvedValue([
        entry(),
        entry({ id: 11 }),
        entry({ id: 12 }),
        entry({ id: 13, diaryId: 3 }),
        entry({ id: 14, isLocked: true }),
        entry({ id: 15, diaryLocked: true }),
      ]);

      await expect(service.bulk(1, { ids: [10, 11, 12, 13, 14, 15], diaryId: 3, action: 'add' })).resolves.toEqual({
        success: true, affectedCount: 1, skippedCount: 5,
      });
      expect(manager.query).toHaveBeenCalledWith(expect.stringContaining('SELECT x, $1::int FROM unnest'), [3, [10]]);
    });

    it('refuses a locked diary or the memoir’s, and answers no entry of the writer’s as missing', async () => {
      repository.find.mockResolvedValue([entry()]);
      await expectApiError(service.bulk(1, { ids: [10], diaryId: 4, action: 'add' }), ConflictException, 'ENTRY_DIARIES_LOCKED');
      await expectApiError(service.bulk(1, { ids: [10], diaryId: 5, action: 'add' }), ConflictException, 'ENTRY_DIARIES_MEMOIR');
      repository.find.mockResolvedValue([]);
      await expectApiError(service.bulk(1, { ids: [10], diaryId: 2, action: 'add' }), NotFoundException, 'ENTRIES_NOT_FOUND');
    });

    it('takes the writer’s entries out of a diary', async () => {
      repository.find.mockResolvedValue([entry(), entry({ id: 11 }), entry({ id: 12 })]);

      await expect(service.bulk(1, { ids: [10, 11, 12, 99], diaryId: 3, action: 'remove' })).resolves.toEqual({
        success: true, affectedCount: 2, skippedCount: 1,
      });
      expect(dataSource.query).toHaveBeenCalledWith('DELETE FROM entry_diaries WHERE diary_id = $1 AND entry_id = ANY($2::int[])', [3, [10, 11, 12]]);
    });
  });
});

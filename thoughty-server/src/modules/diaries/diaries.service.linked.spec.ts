import { ConflictException, NotFoundException } from '@nestjs/common';
import { expectApiError } from '@/common/errors/api-error.test-helpers';
import { DiariesService } from './diaries.service';
import { binEntriesOnlyHere, countDiaryEntries, settleEntriesShownElsewhere } from './diary-linked-entries';

/** Deleting a diary whose entries are also in other diaries (ADR 0027). */
describe('DiariesService with entries in several diaries', () => {
  let manager: { query: jest.Mock };
  let diaries: { findOne: jest.Mock; delete: jest.Mock; manager: { query: jest.Mock; transaction: jest.Mock } };
  let transfer: { moveEntriesToDiary: jest.Mock };
  let service: DiariesService;
  let counts: { only_here: number; also_elsewhere: number };

  beforeEach(() => {
    counts = { only_here: 2, also_elsewhere: 3 };
    manager = { query: jest.fn(async (sql: string) => (sql.includes('AS also_elsewhere') ? [counts] : [])) };
    diaries = {
      findOne: jest.fn(async ({ where }: { where: { isDefault?: boolean; id?: number } }) =>
        where.isDefault ? { id: 1, isDefault: true } : where.id === 5 ? { id: 5, userId: 7, isDefault: false, isLocked: false } : null),
      delete: jest.fn(),
      manager: { query: manager.query, transaction: jest.fn(async (work: (m: unknown) => unknown) => work(manager)) },
    };
    transfer = { moveEntriesToDiary: jest.fn() };
    service = new DiariesService(diaries as never, transfer as never);
  });

  it('says how many entries each choice touches, for the writer’s own diary only', async () => {
    await expect(service.deletionPreview(7, 5)).resolves.toEqual({ onlyHere: 2, alsoElsewhere: 3 });
    await expectApiError(service.deletionPreview(7, 6), NotFoundException, 'DIARY_NOT_FOUND');
  });

  it('asks first while entries are also elsewhere, and deletes nothing without an answer', async () => {
    await expectApiError(service.delete(7, 5, { onlyHere: 'move' }), ConflictException, 'DIARY_DELETE_CHOICE_REQUIRED');
    expect(transfer.moveEntriesToDiary).not.toHaveBeenCalled();
    expect(diaries.delete).not.toHaveBeenCalled();
  });

  it('asks first while entries are only here, and deletes nothing without an answer', async () => {
    counts = { only_here: 2, also_elsewhere: 0 };
    await expectApiError(service.delete(7, 5), ConflictException, 'DIARY_DELETE_CHOICE_REQUIRED');
    await expectApiError(service.delete(7, 5, { alsoElsewhere: 'keep' }), ConflictException, 'DIARY_DELETE_CHOICE_REQUIRED');
    expect(transfer.moveEntriesToDiary).not.toHaveBeenCalled();
    expect(diaries.delete).not.toHaveBeenCalled();
  });

  it('settles those entries as chosen, then moves the rest to the default diary as before', async () => {
    await expect(service.delete(7, 5, { onlyHere: 'move', alsoElsewhere: 'keep' })).resolves.toEqual({ success: true });
    expect(manager.query).toHaveBeenCalledWith(expect.stringContaining('ORDER BY d.position, d.created_at, d.id LIMIT 1), $3)'), [5, 7, 1]);
    expect(manager.query.mock.calls.some(([sql]) => String(sql).includes('SET deleted_at = NOW() WHERE e.diary_id'))).toBe(false);
    expect(transfer.moveEntriesToDiary).toHaveBeenCalledWith(7, 5, 1);
    expect(diaries.delete).toHaveBeenCalledWith({ id: 5, userId: 7 });
  });

  it('sends the entries only here to the recycle bin before moving them with the diary’s other entries', async () => {
    counts = { only_here: 2, also_elsewhere: 0 };
    await expect(service.delete(7, 5, { onlyHere: 'bin' })).resolves.toEqual({ success: true });
    expect(manager.query).toHaveBeenCalledWith(expect.stringContaining('SET deleted_at = NOW() WHERE e.diary_id = $1'), [5, 7]);
    expect(manager.query.mock.calls.some(([sql]) => String(sql).includes('ORDER BY d.position'))).toBe(false);
    expect(transfer.moveEntriesToDiary).toHaveBeenCalledWith(7, 5, 1);
  });

  it('needs no answer for a diary without the writer’s entries, and ignores one that does not apply', async () => {
    counts = { only_here: 0, also_elsewhere: 0 };
    await expect(service.delete(7, 5)).resolves.toEqual({ success: true });
    await expect(service.delete(7, 5, { onlyHere: 'bin', alsoElsewhere: 'delete' })).resolves.toEqual({ success: true });
    expect(manager.query.mock.calls.filter(([sql]) => /deleted_at = NOW|ORDER BY d.position/.test(String(sql)))).toEqual([]);
  });
});

describe('diary linked entries', () => {
  it('counts nothing for a diary without rows', async () => {
    await expect(countDiaryEntries({ query: jest.fn().mockResolvedValue([]) } as never, 5, 7)).resolves.toEqual({ onlyHere: 0, alsoElsewhere: 0 });
  });

  it('sends the entries also elsewhere to the recycle bin, those homed here homed in the default diary first', async () => {
    const query = jest.fn(async (sql: string) => {
      if (sql.startsWith('SELECT e.id')) return [{ id: 11 }];
      if (sql.startsWith('UPDATE entries e SET diary_id = $3')) return [[{ id: 12 }], 1];
      return [];
    });

    await settleEntriesShownElsewhere({ query } as never, 5, 7, 1, 'delete');
    expect(query).toHaveBeenLastCalledWith('UPDATE entries SET deleted_at = NOW() WHERE id = ANY($1::int[]) AND user_id = $2', [[11, 12], 7]);
  });

  it('sends only the writer’s entries homed here and shown nowhere else to the recycle bin', async () => {
    const query = jest.fn();
    await binEntriesOnlyHere({ query } as never, 5, 7);
    expect(query).toHaveBeenCalledWith(
      'UPDATE entries e SET deleted_at = NOW() WHERE e.diary_id = $1 AND e.user_id = $2 AND e.deleted_at IS NULL ' +
        'AND NOT EXISTS (SELECT 1 FROM entry_diaries x WHERE x.entry_id = e.id)',
      [5, 7],
    );
  });

  it('deletes nothing when no entry is also elsewhere', async () => {
    const query = jest.fn(async (sql: string) => (sql.startsWith('UPDATE') ? [[], 0] : []));

    await settleEntriesShownElsewhere({ query } as never, 5, 7, 1, 'delete');
    expect(query).toHaveBeenCalledTimes(2);
  });
});

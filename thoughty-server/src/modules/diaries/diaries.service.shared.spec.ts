import { ConflictException } from '@nestjs/common';
import { expectApiError } from '@/common/errors/api-error.test-helpers';
import { DiariesService } from './diaries.service';

/** Diaries shared with co-writers (ADR 0026), as the owner's diaries list and settings see them. */
describe('DiariesService with shared diaries', () => {
  const diary = (fields: Record<string, unknown> = {}) => ({ id: 2, userId: 1, name: 'Family', icon: '📓', isDefault: false, isLocked: false, ...fields });
  let diaries: Record<'find' | 'findOne' | 'save' | 'update' | 'delete' | 'count' | 'query', jest.Mock> & {
    manager: { transaction: jest.Mock };
  };
  let manager: { query: jest.Mock; update: jest.Mock; save: jest.Mock };
  let transfer: { moveEntriesToDiary: jest.Mock };
  let service: DiariesService;

  beforeEach(() => {
    manager = {
      query: jest.fn().mockResolvedValue([]),
      update: jest.fn((_entity: unknown, criteria: unknown, partial: unknown) => diaries.update(criteria, partial)),
      save: jest.fn((_entity: unknown, value: unknown) => diaries.save(value)),
    };
    diaries = {
      find: jest.fn(async () => [diary({ id: 1, isDefault: true }), diary()]),
      findOne: jest.fn(async ({ where }: { where: { isDefault?: boolean } }) => (where.isDefault ? diary({ id: 1, isDefault: true }) : diary())),
      save: jest.fn(async (value: unknown) => value),
      update: jest.fn(),
      delete: jest.fn(),
      count: jest.fn().mockResolvedValue(1),
      query: jest.fn().mockResolvedValue([]),
      manager: { transaction: jest.fn(async (work: (runner: unknown) => unknown) => work(manager)) },
    };
    transfer = { moveEntriesToDiary: jest.fn() };
    service = new DiariesService(diaries as never, transfer as never);
  });

  it('says how many co-writers each diary has, none for a diary not shared', async () => {
    diaries.query.mockResolvedValueOnce([{ diary_id: 2, count: '3' }]);

    const listed = await service.findAll(1);

    expect(listed.map((item) => [item.id, item.coWriterCount])).toEqual([[1, 0], [2, 3]]);
    expect(diaries.query.mock.calls[0][0]).toContain("m.role = 'coWriter' AND m.status = 'active'");
    expect(diaries.query.mock.calls[0][1]).toEqual([1]);
  });

  it('answers a new diary with no co-writers, and an edited one with its own count', async () => {
    await expect(service.create(1, { name: 'New' })).resolves.toMatchObject({ coWriterCount: 0 });

    diaries.query.mockResolvedValueOnce([{ count: 2 }]);
    await expect(service.update(1, 2, { name: 'Family' })).resolves.toMatchObject({ coWriterCount: 2 });
  });

  it('refuses to make a shared diary the default, where new entries would go by themselves', async () => {
    diaries.query.mockResolvedValueOnce([{ shared: true }]);

    await expectApiError(service.setDefault(1, 2), ConflictException, 'SHARED_DIARY_LOCKED_OUT');
    expect(diaries.update).not.toHaveBeenCalled();

    diaries.query.mockResolvedValueOnce([{ shared: false }]).mockResolvedValueOnce([{ count: 0 }]);
    await expect(service.setDefault(1, 2)).resolves.toMatchObject({ isDefault: true, coWriterCount: 0 });
  });

  it('gives each co-writer their entries back in their own default diary before the diary goes', async () => {
    await expect(service.delete(1, 2)).resolves.toEqual({ success: true });

    // Counted first, for the writer's entries also in other diaries (none here)
    expect(manager.query.mock.calls[0][0]).toContain('AS also_elsewhere');
    const [sql, parameters] = manager.query.mock.calls[1];
    expect(sql).toContain('d.user_id = e.user_id AND d.is_default');
    expect(sql).toContain('e.user_id <> (SELECT owner.user_id FROM diaries owner WHERE owner.id = $1)');
    expect(parameters).toEqual([2]);
    expect(transfer.moveEntriesToDiary).toHaveBeenCalledWith(1, 2, 1);
    expect(manager.query.mock.invocationCallOrder[1]).toBeLessThan(transfer.moveEntriesToDiary.mock.invocationCallOrder[0]);
  });
});

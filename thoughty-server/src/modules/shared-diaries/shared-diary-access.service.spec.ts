import { featureFlagsWith } from '@/common/feature-flags/feature-flags.test-helpers';
import { SharedDiaryAccessService } from './shared-diary-access.service';

function queryBuilder(entry: unknown) {
  const qb: Record<string, jest.Mock> = {};
  for (const method of ['where', 'andWhere', 'withDeleted', 'setLock']) qb[method] = jest.fn(() => qb);
  qb.getOne = jest.fn().mockResolvedValue(entry);
  return qb;
}

describe('SharedDiaryAccessService', () => {
  const entry = { id: 4, userId: 2 };
  let qb: ReturnType<typeof queryBuilder>;
  let dataSource: { query: jest.Mock; manager: { getRepository: jest.Mock } };

  const access = (flags = {}) => new SharedDiaryAccessService(dataSource as never, featureFlagsWith(flags));

  beforeEach(() => {
    qb = queryBuilder(entry);
    dataSource = { query: jest.fn(), manager: { getRepository: jest.fn(() => ({ createQueryBuilder: () => qb })) } };
  });

  it('scopes entries to the writer’s own and their shared diaries’, or to their own while the feature is off', async () => {
    await expect(access().entryScope('e', ':userId')).resolves.toContain("e.user_id = :userId OR (e.diary_id IN (SELECT sdm.diary_id FROM diary_members sdm WHERE sdm.user_id = :userId AND sdm.status = 'active')");
    await expect(access().entryScope('e', '$1')).resolves.toContain('NOT (e.is_locked OR e.diary_locked)');
    await expect(access({ sharedDiaries: false }).entryScope('e', '$1')).resolves.toBe('e.user_id = $1');
  });

  it('finds an entry the writer may work on, from the recycle bin and locked for update when asked', async () => {
    const manager = { getRepository: jest.fn(() => ({ createQueryBuilder: () => qb })) };

    await expect(access().findEntry(1, 4, { withDeleted: true, lock: true, manager: manager as never })).resolves.toBe(entry);
    expect(qb.where).toHaveBeenCalledWith('e.id = :id', { id: 4 });
    expect(qb.andWhere).toHaveBeenCalledWith(expect.stringContaining('e.sealed_until IS NULL'), { userId: 1 });
    expect(qb.withDeleted).toHaveBeenCalled();
    expect(qb.setLock).toHaveBeenCalledWith('pessimistic_write');

    await access().findEntry(1, 4);
    expect(dataSource.manager.getRepository).toHaveBeenCalled();
  });

  it('finds another member’s entry only, and none while the feature is off', async () => {
    await expect(access().findMemberEntry(1, 4, { withDeleted: true, lock: true })).resolves.toBe(entry);
    expect(qb.andWhere).toHaveBeenCalledWith('e.user_id <> :userId');
    expect(qb.andWhere).toHaveBeenCalledWith(expect.stringContaining('user_blocks sdb'), { userId: 1 });
    expect(qb.withDeleted).toHaveBeenCalled();

    await expect(access({ sharedDiaries: false }).findMemberEntry(1, 4)).resolves.toBeNull();
  });

  it('tells a diary shared with the writer, and where they may write', async () => {
    dataSource.query.mockResolvedValueOnce([{ shared: true }]).mockResolvedValueOnce([]);
    await expect(access().isSharedWith(1, 7)).resolves.toBe(true);
    await expect(access().isSharedWith(1, 7)).resolves.toBe(false);
    expect(dataSource.query.mock.calls[0][1]).toEqual([1, 7]);
    await expect(access({ sharedDiaries: false }).isSharedWith(1, 7)).resolves.toBe(false);
    expect(dataSource.query).toHaveBeenCalledTimes(2);

    dataSource.query.mockResolvedValueOnce([{ allowed: true }]).mockResolvedValueOnce([{ allowed: false }]);
    await expect(access().canWriteIn(1, 7)).resolves.toBe(true);
    await expect(access({ sharedDiaries: false }).canWriteIn(1, 7)).resolves.toBe(false);
    expect(dataSource.query.mock.calls[2][1]).toEqual([1, 7, true]);
    expect(dataSource.query.mock.calls[3][1]).toEqual([1, 7, false]);
  });
});

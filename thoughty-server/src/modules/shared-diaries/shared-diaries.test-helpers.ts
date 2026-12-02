import type { DataSource } from 'typeorm';
import type { FeatureFlag } from '@/common/feature-flags';
import { featureFlagsWith } from '@/common/feature-flags/feature-flags.test-helpers';
import { SharedDiaryAccessService, entryReadScope } from './shared-diary-access.service';

/** A real `SharedDiaryAccessService` on the test database: every feature on, except those given as false. */
export function sharedDiaryAccessOn(
  dataSource: DataSource,
  flags: Partial<Record<FeatureFlag, boolean>> = {},
): SharedDiaryAccessService {
  return new SharedDiaryAccessService(dataSource, featureFlagsWith(flags));
}

/**
 * A stand-in `SharedDiaryAccessService` for unit specs: `shared` are the diaries shared with every writer, and the
 * read scopes are the real ones built from them; another member's entry is found by `findMemberEntry` when set.
 * `owned` are those among them every writer owns, which books and exports read whole; `readableDiary` answers every
 * diary as the writer's own, named Home, unless replaced.
 */
export function sharedDiaryAccessStub(shared: number[] = [], owned: number[] = []) {
  const ownedSharedDiaryIds = jest.fn(async (_userId: number) => [...owned]);
  return {
    shared,
    ownedSharedDiaryIds,
    wholeDiaryScope: jest.fn(async (userId: number, diaryId?: number | null) =>
      entryReadScope(userId, diaryId ? await ownedSharedDiaryIds(userId) : [], diaryId)),
    readableDiary: jest.fn(async (userId: number, diaryId: number) => ({ id: diaryId, userId, name: 'Home' })),
    enabled: jest.fn().mockResolvedValue(true),
    sharedDiaryIds: jest.fn(async () => [...shared]),
    isSharedWith: jest.fn(async (_userId: number, diaryId: number) => shared.includes(diaryId)),
    readScope: jest.fn(async (userId: number, diaryId?: number | null) => entryReadScope(userId, shared, diaryId)),
    entryScope: jest.fn(async (alias: string, reader: string) => `${alias}.user_id = ${reader}`),
    readableScope: jest.fn(async (alias: string, reader: string) => `${alias}.user_id = ${reader}`),
    findMemberEntry: jest.fn().mockResolvedValue(null),
  };
}

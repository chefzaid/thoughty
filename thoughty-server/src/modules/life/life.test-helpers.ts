import type { LifeArea, LifeMetric } from '@/database/entities';

const at = new Date('2026-12-03T09:00:00Z');

export const healthArea = (changes: Partial<LifeArea> = {}): LifeArea => ({
  id: 3, userId: 7, name: 'Health', icon: '🏃', color: '#2A9D8F', description: null, position: 0, archivedAt: null,
  startsOn: null, endsOn: null, eraId: null, diaryId: null, tags: [], sensitive: false, createdAt: at, updatedAt: at, ...changes,
}) as LifeArea;

export const happinessMetric = (changes: Partial<LifeMetric> = {}): LifeMetric => ({
  id: 12, areaId: 3, subAreaId: null, name: 'Happiness', helpText: null, type: 'rating', frequency: 'month',
  direction: 'higher', minValue: '1.000000', maxValue: '5.000000', unit: null, labels: [], position: 0, archivedAt: null,
  scaleId: null, startsOn: null, endsOn: null, eraId: null, replacesMetricId: null, checkIn: true, rollup: null, logId: null, logFieldId: null,
  createdAt: at, updatedAt: at, ...changes,
}) as LifeMetric;

/** A repository double whose transactions run at once on a manager answering `query` and `getRepository`. */
export function repositoryDouble() {
  const queryBuilder = {
    innerJoin: jest.fn().mockReturnThis(),
    where: jest.fn().mockReturnThis(),
    getOne: jest.fn(),
  };
  const repository = {
    find: jest.fn().mockResolvedValue([]),
    findOne: jest.fn(),
    count: jest.fn().mockResolvedValue(0),
    create: jest.fn((value: object) => value),
    save: jest.fn(async (value: object) => ({ id: 3, createdAt: at, updatedAt: at, ...value })),
    delete: jest.fn().mockResolvedValue({ affected: 1 }),
    query: jest.fn().mockResolvedValue([]),
    createQueryBuilder: jest.fn(() => queryBuilder),
    manager: {} as { transaction: jest.Mock; getRepository: jest.Mock },
  };
  const manager = { query: jest.fn().mockResolvedValue([{ next: 2 }]), getRepository: jest.fn((_entity: unknown) => repository) as jest.Mock };
  repository.manager = { transaction: jest.fn((work: (inner: typeof manager) => unknown) => work(manager)), getRepository: jest.fn(() => repository) };
  return { repository, manager, queryBuilder };
}

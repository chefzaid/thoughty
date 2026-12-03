import { createAccountActivityMock } from '@/modules/auth/account-activity/account-activity.test-helpers';
import { UserDataExportService } from './user-data-export.service';

/** A repository with nothing in it, for the parts of the download these specs do not look at. */
const emptyRepository = () => ({
  find: jest.fn().mockResolvedValue([]),
  findOne: jest.fn().mockResolvedValue(null),
  query: jest.fn().mockResolvedValue([]),
});

/** The entries repository is the fourth the service takes; its raw queries read Life ERP too. */
function build(entryRepository: ReturnType<typeof emptyRepository>) {
  const repositories = Array.from({ length: 19 }, emptyRepository);
  repositories[3] = entryRepository;
  const timeCapsules = { reveal: jest.fn(async (rows: unknown[]) => rows) };
  const Service = UserDataExportService as unknown as new (...dependencies: unknown[]) => UserDataExportService;
  return new Service(...repositories, timeCapsules, ...Array.from({ length: 7 }, emptyRepository), createAccountActivityMock(), ...Array.from({ length: 6 }, emptyRepository));
}

describe('UserDataExportService Life ERP', () => {
  it('carries every area of the writer with its metrics and their values (ADR 0029)', async () => {
    const entries = emptyRepository();
    const areas = [{
      id: 3,
      name: 'Health',
      archivedAt: null,
      subAreas: [{ id: 1, name: 'Sleep', position: 0 }],
      metrics: [{ id: 12, name: 'Rest', type: 'rating', values: [{ periodStart: '2026-03-01', value: 0, notApplicable: false }] }],
    }];
    entries.query.mockImplementation(async (sql: string) => (sql.includes('FROM life_areas a') ? areas : []));

    const data = await build(entries).downloadData(1);

    expect(data.lifeErp).toEqual(areas);
    const [[, parameters]] = entries.query.mock.calls.filter(([statement]) => String(statement).includes('FROM life_areas a'));
    expect(parameters).toEqual([1]);
  });

  it('holds an empty list for a writer who never tracked anything', async () => {
    expect((await build(emptyRepository()).downloadData(1)).lifeErp).toEqual([]);
  });
});

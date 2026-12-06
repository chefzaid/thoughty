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
    const scales = [{ id: 2, name: 'Quality', minValue: 1, maxValue: 5, labels: [{ value: 5, label: 'Excellent' }] }];
    const reflections = [{ day: '2026-12-06', entryId: 40 }];
    const goals = [{ id: 4, metricId: 12, measure: 'average', target: '4.000000' }];
    const dashboards = [{ id: 2, name: 'Overview', widgets: [{ id: 5, kind: 'wheel', span: 'year' }] }];
    const events = [{ entryId: 40, areaId: 3, impact: 2 }];
    const outlooks = [{ year: 2026, areaId: 3, hope: 7, intention: 'Ship it' }];
    entries.query.mockImplementation(async (sql: string) => {
      if (sql.includes('FROM life_events v')) return events;
      if (sql.includes('FROM life_year_outlooks o')) return outlooks;
      if (sql.includes('FROM life_areas a')) return areas;
      if (sql.includes('FROM life_goals')) return goals;
      if (sql.includes('FROM life_dashboards d')) return dashboards;
      if (sql.includes('FROM life_check_in_reflections')) return reflections;
      return sql.includes('FROM life_scales') ? scales : [];
    });

    const data = await build(entries).downloadData(1);

    expect(data.lifeErp).toEqual(areas);
    expect(data.lifeErpScales).toEqual(scales);
    expect(data.lifeCheckInReflections).toEqual(reflections);
    expect(data.lifeErpGoals).toEqual(goals);
    expect(data.lifeErpDashboards).toEqual(dashboards);
    expect(data.lifeErpEvents).toEqual(events);
    expect(data.lifeErpOutlooks).toEqual(outlooks);
    const [[, parameters]] = entries.query.mock.calls.filter(([statement]) => String(statement).includes('FROM life_areas a'));
    expect(parameters).toEqual([1]);
  });

  it('holds an empty list for a writer who never tracked anything', async () => {
    const data = await build(emptyRepository()).downloadData(1);
    expect(data.lifeErp).toEqual([]);
    expect(data.lifeErpScales).toEqual([]);
    expect(data.lifeCheckInReflections).toEqual([]);
    expect(data.lifeErpGoals).toEqual([]);
    expect(data.lifeErpDashboards).toEqual([]);
    expect(data.lifeErpEvents).toEqual([]);
    expect(data.lifeErpOutlooks).toEqual([]);
  });
});

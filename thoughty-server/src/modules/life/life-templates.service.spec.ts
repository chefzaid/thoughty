import { BadRequestException } from '@nestjs/common';
import { expectApiError } from '@/common/errors/api-error.test-helpers';
import { LIFE_AREA_LIMIT, LIFE_METRIC_LIMIT, LIFE_SCALE_LIMIT, LIFE_SUB_AREA_LIMIT, type ApplyLifeTemplateDto } from './dto';
import { LifeTemplatesService } from './life-templates.service';

type Row = { id: number; name: string; areaId?: number; userId?: number } & Record<string, unknown>;

/** A manager over in-memory tables, enough for applying: finds by owner, saves with new ids, answers the locks and positions. */
function managerDouble(tables: { LifeArea: Row[]; LifeSubArea: Row[]; LifeMetric: Row[]; LifeScale?: Row[]; LifeLog?: Row[]; LifeLogField?: Row[] }, currency: string | null = null) {
  let nextId = 100;
  const repository = (rows: Row[]) => ({
    find: jest.fn(async ({ where }: { where: Partial<Row> }) => rows.filter((row) => Object.entries(where).every(([key, value]) => row[key] === value))),
    create: jest.fn((value: object) => value),
    save: jest.fn(async (value: Row | Row[]) => {
      const saved = (Array.isArray(value) ? value : [value]).map((row) => ({ ...row, id: nextId++ }));
      rows.push(...saved);
      return Array.isArray(value) ? saved : saved[0];
    }),
  });
  const repositories = {
    LifeArea: repository(tables.LifeArea),
    LifeSubArea: repository(tables.LifeSubArea),
    LifeMetric: repository(tables.LifeMetric),
    LifeScale: repository(tables.LifeScale ?? []),
    LifeLog: repository(tables.LifeLog ?? []),
    LifeLogField: repository(tables.LifeLogField ?? []),
  };
  const manager = {
    query: jest.fn(async (sql: string): Promise<unknown> => (sql.includes('COALESCE(MAX(position)') ? [{ next: 4 }] : [])),
    getRepository: jest.fn((entity: { name: keyof typeof repositories }) => repositories[entity.name]),
  };
  const settings = { findOne: jest.fn(async () => (currency === null ? null : { value: currency })) };
  const areaRepository = { manager: { transaction: jest.fn((work: (inner: typeof manager) => unknown) => work(manager)), getRepository: jest.fn(() => settings) } };
  return { manager, repositories, service: new LifeTemplatesService(areaRepository as never) };
}

const apply = (areas: ApplyLifeTemplateDto['areas'], language: ApplyLifeTemplateDto['language'] = 'en'): ApplyLifeTemplateDto => ({ language, areas });

describe('LifeTemplatesService', () => {
  it('lists the catalogue in the language asked for, English by default, worked out once per language', () => {
    const { service } = managerDouble({ LifeArea: [], LifeSubArea: [], LifeMetric: [] });
    expect(service.list().areas[0].name).toBe('Life');
    expect(service.list('es').areas[0].name).toBe('Vida');
    expect(service.list('es')).toBe(service.list('es'));
  });

  it('creates the chosen areas last, their sub-areas as metrics need them, and the metrics with their definitions', async () => {
    const tables = { LifeArea: [] as Row[], LifeSubArea: [] as Row[], LifeMetric: [] as Row[] };
    const { manager, service } = managerDouble(tables);

    const result = await service.apply(7, apply([
      { key: 'life', metrics: ['happiness', 'outlook-general'] },
      { key: 'work', metrics: [], newMetrics: [{ name: 'Commute', type: 'number', frequency: 'month' }] },
    ]));

    expect(tables.LifeArea.map((area) => [area.name, area.userId, area.position, area.icon])).toEqual([['Life', 7, 4, '🌱'], ['Work', 7, 5, '💼']]);
    expect(tables.LifeSubArea.map((subArea) => [subArea.name, subArea.areaId])).toEqual([['Outlook', tables.LifeArea[0].id]]);
    expect(tables.LifeMetric.map((metric) => [metric.name, metric.subAreaId, metric.type, metric.minValue, metric.maxValue, metric.position])).toEqual([
      ['Happiness', null, 'rating', '1', '5', 4],
      ['General', tables.LifeSubArea[0].id, 'rating', '1', '5', 5],
      ['Commute', null, 'number', null, null, 4],
    ]);
    expect(tables.LifeMetric[0].labels).toEqual(expect.arrayContaining([{ value: 5, label: 'Excellent' }]));
    expect(tables.LifeMetric[2]).toMatchObject({ direction: 'higher', helpText: null, frequency: 'month' });
    expect(result).toEqual({
      areaIds: tables.LifeArea.map((area) => area.id),
      subAreaIds: [tables.LifeSubArea[0].id],
      metricIds: tables.LifeMetric.map((metric) => metric.id),
      scaleIds: expect.any(Array),
      logIds: [],
      keptAreas: 0,
      keptMetrics: 0,
      keptLogs: 0,
    });
    expect(manager.query).toHaveBeenCalledWith('SELECT pg_advisory_xact_lock(hashtext($1), $2)', ['life_areas', 7]);
    expect(manager.query).toHaveBeenCalledWith('SELECT pg_advisory_xact_lock(hashtext($1), $2)', ['life_metrics', tables.LifeArea[0].id]);
  });

  it('adds the chosen logs with their fields, keeping a log the writer has by name, up to the area’s limit', async () => {
    const tables = {
      LifeArea: [{ id: 1, userId: 7, name: 'Activités' }] as Row[],
      LifeSubArea: [] as Row[],
      LifeMetric: [] as Row[],
      LifeLog: [{ id: 3, areaId: 1, name: 'LIVRES' }] as Row[],
      LifeLogField: [] as Row[],
    };
    const { service } = managerDouble(tables);

    const result = await service.apply(7, apply([{ key: 'activities', metrics: [], logs: ['festivals', 'books'] }, { key: 'travels', metrics: [], logs: ['trips'] }], 'fr'));

    // The catalogue's order: Travels, then Activities
    expect(tables.LifeLog.map((log) => [log.name, log.areaId, log.icon])).toEqual([['LIVRES', 1, undefined], ['Séjours', tables.LifeArea[1].id, '🧳'], ['Festivals', 1, '🎪']]);
    const trips = tables.LifeLog[1].id;
    expect(tables.LifeLogField.filter((field) => field.logId === trips).map((field) => [field.name, field.type, field.unit, field.position])).toEqual([
      ['Pays', 'text', null, 0], ['Villes', 'text', null, 1], ['Région', 'choice', null, 2], ['Avec', 'choice', null, 3],
      ['Dépenses', 'money', '€', 4], ['Note', 'rating', null, 5], ['Commentaires', 'text', null, 6],
    ]);
    expect(result).toMatchObject({ logIds: [trips, tables.LifeLog[2].id], keptLogs: 1, keptAreas: 1 });

    const full = managerDouble({ LifeArea: [{ id: 1, userId: 7, name: 'Activities' }], LifeSubArea: [], LifeMetric: [], LifeLog: Array.from({ length: 20 }, (_, id) => ({ id, areaId: 1, name: `Log ${id}` })) });
    await expectApiError(full.service.apply(7, apply([{ key: 'activities', metrics: [], logs: ['books'] }])), BadRequestException, 'LIFE_LOG_LIMIT_REACHED');
    await expectApiError(full.service.apply(7, apply([{ key: 'activities', metrics: [], logs: ['trips'] }])), BadRequestException, 'LIFE_TEMPLATE_UNKNOWN');
  });

  it('feeds a yearly expense from the writer’s log of the template’s names once every area has its logs, a number typed in without it', async () => {
    const tables = { LifeArea: [] as Row[], LifeSubArea: [] as Row[], LifeMetric: [] as Row[], LifeLog: [] as Row[], LifeLogField: [] as Row[] };
    const { manager, service } = managerDouble(tables);
    manager.query.mockImplementation(async (sql: string, parameters: unknown[] = []): Promise<unknown> => {
      if (sql.includes('COALESCE(MAX(position)')) return [{ next: 4 }];
      if (sql.includes('FROM life_logs l')) return parameters[2] === 'Trips' ? [{ logId: 50, fieldId: 51, fieldType: 'money' }] : [];
      return [];
    });

    const result = await service.apply(7, apply([{ key: 'finances', metrics: ['travel-spending', 'goods', 'income'] }, { key: 'travels', metrics: [], logs: ['trips'] }]));

    // The log metrics come last, in the places they were given, once Travels has its Trips
    expect(tables.LifeMetric.map((metric) => [metric.name, metric.type, metric.logId ?? null, metric.logFieldId ?? null, metric.position, metric.checkIn ?? null])).toEqual([
      ['Income', 'number', null, null, 6, null],
      ['Travels', 'log', 50, 51, 4, false],
      ['Goods', 'number', null, null, 5, true],
    ]);
    expect(manager.query).toHaveBeenCalledWith(expect.stringContaining('lower(l.name) = lower($3)'), [7, 'Travels', 'Trips', 'Expenses']);
    expect(tables.LifeMetric[1]).toMatchObject({ unit: '$', minValue: null, helpText: expect.stringContaining('Trips log') });
    expect(tables.LifeMetric[2]).toMatchObject({ helpText: null });
    expect(result.metricIds).toEqual(tables.LifeMetric.map((metric) => metric.id));
  });

  it('lists and applies the amounts in the writer’s currency when they chose one', async () => {
    const tables = { LifeArea: [] as Row[], LifeSubArea: [] as Row[], LifeMetric: [] as Row[] };
    const { service } = managerDouble(tables, 'CHF');

    const listed = await service.listFor(7, 'en');
    expect(listed.areas.find((area) => area.key === 'finances')?.metrics.find((metric) => metric.key === 'income')).toMatchObject({ unit: 'CHF' });
    expect(service.list('en').areas.find((area) => area.key === 'finances')?.metrics.find((metric) => metric.key === 'income')).toMatchObject({ unit: '$' });
    await service.apply(7, apply([{ key: 'finances', metrics: ['income'] }]));
    expect(tables.LifeMetric).toEqual([expect.objectContaining({ name: 'Income', unit: 'CHF' })]);
  });

  it('merges by name, whatever the case: what the writer has stays as it is and only what is missing is added', async () => {
    const tables = {
      LifeArea: [{ id: 1, userId: 7, name: 'LIFE', icon: '🙂' }, { id: 2, userId: 8, name: 'Work' }] as Row[],
      LifeSubArea: [{ id: 5, areaId: 1, name: 'outlook' }] as Row[],
      LifeMetric: [{ id: 9, areaId: 1, name: 'happiness', type: 'number' }] as Row[],
    };
    const { service } = managerDouble(tables);

    const result = await service.apply(7, apply([
      { key: 'life', metrics: ['happiness', 'outlook-general'], newMetrics: [{ name: 'General', type: 'rating', frequency: 'year' }] },
    ]));

    expect(tables.LifeArea).toHaveLength(2);
    expect(tables.LifeArea[0]).toEqual({ id: 1, userId: 7, name: 'LIFE', icon: '🙂' });
    expect(tables.LifeSubArea).toHaveLength(1);
    expect(tables.LifeMetric.map((metric) => [metric.name, metric.subAreaId ?? null])).toEqual([['happiness', null], ['General', 5]]);
    expect(tables.LifeMetric[0]).toEqual({ id: 9, areaId: 1, name: 'happiness', type: 'number' });
    expect(result).toMatchObject({ areaIds: [], subAreaIds: [], keptAreas: 1, keptMetrics: 2 });
  });

  it('adds the shared scales of its ratings to the writer’s presets, or uses theirs of the same name and range', async () => {
    const quality = { id: 3, userId: 7, name: 'quality', minValue: 1, maxValue: 5, labels: [{ value: 5, label: 'Superb' }] };
    const hope = { id: 4, userId: 7, name: 'Hope', minValue: 0, maxValue: 10, labels: [] };
    const tables = { LifeArea: [] as Row[], LifeSubArea: [] as Row[], LifeMetric: [] as Row[], LifeScale: [quality, hope] as Row[] };
    const { manager, service } = managerDouble(tables);

    const result = await service.apply(7, apply([{ key: 'life', metrics: ['happiness', 'outlook-general'] }, { key: 'work', metrics: ['stress'] }]));

    // Theirs of the same range, with its words; another range is left alone; a scale they lack is added
    expect(tables.LifeMetric.map((metric) => [metric.name, metric.scaleId])).toEqual([['Happiness', 3], ['General', null], ['Stress', tables.LifeScale[2].id]]);
    expect(tables.LifeMetric[0].labels).toEqual([{ value: 5, label: 'Superb' }]);
    expect(tables.LifeMetric[1].labels).toEqual(expect.arrayContaining([{ value: 5, label: 'Confident' }]));
    expect(tables.LifeScale[2]).toMatchObject({ userId: 7, name: 'Stress', minValue: 1, maxValue: 5, labels: expect.arrayContaining([{ value: 5, label: 'Stressful' }]) });
    expect(result.scaleIds).toEqual([tables.LifeScale[2].id]);
    expect(manager.query).toHaveBeenCalledWith('SELECT pg_advisory_xact_lock(hashtext($1), $2)', ['life_scales', 7]);

    // Past the limit, ratings keep the template's words as their own
    const full = managerDouble({
      LifeArea: [], LifeSubArea: [], LifeMetric: [],
      LifeScale: Array.from({ length: LIFE_SCALE_LIMIT }, (_, index) => ({ id: index + 1, userId: 7, name: `Scale ${index}`, minValue: 1, maxValue: 5 })),
    });
    await expect(full.service.apply(7, apply([{ key: 'life', metrics: ['happiness'] }]))).resolves.toMatchObject({ scaleIds: [] });
  });

  it('adds no metric at all to an area that already has every one chosen', async () => {
    const tables = { LifeArea: [{ id: 1, userId: 7, name: 'Life' }] as Row[], LifeSubArea: [] as Row[], LifeMetric: [{ id: 9, areaId: 1, name: 'Happiness' }] as Row[] };
    const { repositories, service } = managerDouble(tables);
    await expect(service.apply(7, apply([{ key: 'life', metrics: ['happiness'] }]))).resolves.toMatchObject({ metricIds: [], keptMetrics: 1 });
    expect(repositories.LifeMetric.save).not.toHaveBeenCalled();
  });

  it('refuses the whole template when it would go past a limit', async () => {
    const full = (count: number, row: (index: number) => Row) => Array.from({ length: count }, (_, index) => row(index));
    const areas = managerDouble({ LifeArea: full(LIFE_AREA_LIMIT, (index) => ({ id: index + 1, userId: 7, name: `Area ${index}` })), LifeSubArea: [], LifeMetric: [] });
    await expectApiError(areas.service.apply(7, apply([{ key: 'life', metrics: [] }])), BadRequestException, 'LIFE_AREA_LIMIT_REACHED');

    const life = [{ id: 1, userId: 7, name: 'Life' }];
    const metrics = managerDouble({ LifeArea: life, LifeSubArea: [], LifeMetric: full(LIFE_METRIC_LIMIT, (index) => ({ id: index + 10, areaId: 1, name: `M ${index}` })) });
    await expectApiError(metrics.service.apply(7, apply([{ key: 'life', metrics: ['happiness'] }])), BadRequestException, 'LIFE_METRIC_LIMIT_REACHED');

    const subAreas = managerDouble({ LifeArea: life, LifeSubArea: full(LIFE_SUB_AREA_LIMIT, (index) => ({ id: index + 10, areaId: 1, name: `S ${index}` })), LifeMetric: [] });
    await expectApiError(subAreas.service.apply(7, apply([{ key: 'life', metrics: ['outlook-money'] }])), BadRequestException, 'LIFE_SUB_AREA_LIMIT_REACHED');
  });

  it('refuses an area or metric the templates do not have before writing anything', async () => {
    const { manager, service } = managerDouble({ LifeArea: [], LifeSubArea: [], LifeMetric: [] });
    await expectApiError(service.apply(7, apply([{ key: 'pets', metrics: [] }])), BadRequestException, 'LIFE_TEMPLATE_UNKNOWN');
    expect(manager.query).not.toHaveBeenCalled();
  });

  it('takes back the writer’s own empty metrics, then empty sub-areas and areas, and says what stayed', async () => {
    const { manager, service } = managerDouble({ LifeArea: [], LifeSubArea: [], LifeMetric: [] });
    manager.query.mockImplementation(async (sql: string) => {
      if (sql.includes('"keptLogs"')) return [{ keptLogs: 1 }];
      if (sql.startsWith('SELECT COUNT')) return [{ kept: 1 }];
      if (sql.includes('DELETE FROM life_logs')) return [[], 2];
      if (sql.includes('DELETE FROM life_metrics')) return [[], 3];
      if (sql.includes('DELETE FROM life_sub_areas')) return [[], 1];
      if (sql.includes('DELETE FROM life_areas')) return [[], 2];
      if (sql.includes('DELETE FROM life_scales')) return [[], 1];
      return [];
    });

    await expect(service.undo(7, { areaIds: [1, 2], subAreaIds: [5], metricIds: [9, 10, 11, 12], scaleIds: [4], logIds: [6, 7, 8] }))
      .resolves.toEqual({ removedAreas: 2, removedSubAreas: 1, removedMetrics: 3, removedScales: 1, removedLogs: 2, keptMetrics: 1, keptLogs: 1 });
    expect(manager.query).toHaveBeenCalledWith(expect.stringContaining('DELETE FROM life_logs'), [[6, 7, 8], 7]);
    const statements = manager.query.mock.calls.map(([sql]) => String(sql));
    expect(statements.findIndex((sql) => sql.includes('DELETE FROM life_logs'))).toBeLessThan(statements.findIndex((sql) => sql.includes('DELETE FROM life_areas')));
    expect(manager.query).toHaveBeenCalledWith(expect.stringContaining('DELETE FROM life_scales'), [[4], 7]);
    expect(manager.query).toHaveBeenCalledWith(expect.stringContaining('DELETE FROM life_metrics'), [[9, 10, 11, 12], 7]);
    expect(manager.query).toHaveBeenCalledWith(expect.stringContaining('DELETE FROM life_areas'), [[1, 2], 7]);
  });
});

import { BadRequestException, NotFoundException } from '@nestjs/common';
import type { DataSource } from 'typeorm';
import { expectApiError } from '@/common/errors/api-error.test-helpers';
import {
  createPostgresTestDatabase,
  describePostgres,
  POSTGRES_SETUP_TIMEOUT_MS,
  type PostgresTestDatabase,
} from '@/database/postgres-test-database.test-helpers';
import { LifeArea, LifeMetric, LifeMetricValue, LifeSubArea, User } from '@/database/entities';
import { LIFE_AREA_LIMIT } from './dto';
import { LifeAreasService } from './life-areas.service';
import { LifeMetricsService } from './life-metrics.service';
import { LifeTemplatesService } from './life-templates.service';
import { LifeValuesService } from './life-values.service';
import { LifeCountersService } from './life-counters';
import { LifeLogFeedsService } from './life-log-feeds';
import { WritersCalendarService } from '@/modules/writers-calendar';

describePostgres('PostgreSQL Life ERP templates', () => {
  let database: PostgresTestDatabase;
  let dataSource: DataSource;
  let areas: LifeAreasService;
  let metrics: LifeMetricsService;
  let values: LifeValuesService;
  let templates: LifeTemplatesService;
  let writerId: number;
  let otherId: number;

  beforeAll(async () => {
    database = await createPostgresTestDatabase();
    dataSource = database.dataSource;
    const calendar = new WritersCalendarService(dataSource);
    areas = new LifeAreasService(dataSource.getRepository(LifeArea), dataSource.getRepository(LifeSubArea));
    metrics = new LifeMetricsService(dataSource.getRepository(LifeMetric), areas);
    values = new LifeValuesService(dataSource.getRepository(LifeMetricValue), areas, metrics, new LifeCountersService(dataSource.getRepository(LifeMetric), calendar), calendar, new LifeLogFeedsService(dataSource.getRepository(LifeMetric), calendar));
    templates = new LifeTemplatesService(dataSource.getRepository(LifeArea));
  }, POSTGRES_SETUP_TIMEOUT_MS);
  afterAll(async () => { await database?.drop(); });

  beforeEach(async () => {
    await dataSource.query('TRUNCATE users RESTART IDENTITY CASCADE');
    const users = dataSource.getRepository(User);
    writerId = (await users.save({ username: 'writer', email: 'writer@example.com' })).id;
    otherId = (await users.save({ username: 'other', email: 'other@example.com' })).id;
  });

  const fullExample = () => templates.list('en').templates.find((template) => template.key === 'full-example')!.areas;

  it('applies the full example as ordinary areas, sub-areas and metrics the API reads back', async () => {
    const result = await templates.apply(writerId, { language: 'en', areas: fullExample() });

    const { areas: listed } = await areas.list(writerId);
    expect(listed.map((area) => area.name)).toEqual(['Life', 'Health', 'Work', 'Passions', 'Socials', 'Workout', 'Finances', 'Assets', 'Travels', 'Activities', 'Goods']);
    const logs = (await dataSource.query('SELECT l.name, COUNT(f.id)::int AS fields FROM life_logs l JOIN life_log_fields f ON f.log_id = l.id GROUP BY l.id ORDER BY l.id')) as { name: string; fields: number }[];
    expect(logs).toEqual([
      { name: 'Past relationships', fields: 2 }, { name: 'Trips', fields: 7 }, { name: 'Festivals', fields: 4 }, { name: 'Books', fields: 4 }, { name: 'Purchases', fields: 2 },
    ]);
    expect(result.logIds).toHaveLength(5);
    expect(result.areaIds).toEqual(listed.map((area) => area.id));
    const total = listed.reduce((sum, area) => sum + area.metricCount, 0);
    expect(result.metricIds).toHaveLength(total);
    const socials = await metrics.describeArea(writerId, listed[4].id);
    expect(socials.subAreas.map((subArea) => subArea.name)).toEqual(['Dating', 'Friends and acquaintances', 'Family']);
    expect(socials.metrics.find((metric) => metric.name === 'Friendships')).toMatchObject({
      type: 'rating', frequency: 'month', minValue: 1, maxValue: 5, subAreaId: socials.subAreas[1].id, position: 4,
    });
    await expect(values.set(writerId, result.metricIds[0], '2026-03', { value: 4 })).resolves.toMatchObject({ value: 4 });
    expect((await areas.list(otherId)).areas).toEqual([]);
  });

  it('merges by name a second time and in another case, never changing what the writer has', async () => {
    const health = await areas.create(writerId, { name: 'HEALTH', icon: '❤️', description: 'Mine' });
    const sleep = await metrics.create(writerId, health.id, { name: 'sleep', type: 'number', frequency: 'month', unit: 'h' });
    const choice = [{ key: 'health', metrics: ['overall', 'sleep', 'energy'] }];

    const first = await templates.apply(writerId, { language: 'en', areas: choice });
    expect(first).toMatchObject({ areaIds: [], keptAreas: 1, keptMetrics: 1 });
    const second = await templates.apply(writerId, { language: 'en', areas: choice });
    expect(second).toEqual({ areaIds: [], subAreaIds: [], metricIds: [], scaleIds: [], logIds: [], keptAreas: 1, keptMetrics: 3, keptLogs: 0 });

    const detail = await metrics.describeArea(writerId, health.id);
    expect(detail.area).toMatchObject({ name: 'HEALTH', icon: '❤️', description: 'Mine' });
    expect(detail.metrics.map((metric) => metric.name)).toEqual(['sleep', 'Overall', 'Energy']);
    expect(detail.metrics[0]).toMatchObject({ id: sleep.id, type: 'number', unit: 'h' });
    expect(detail.subAreas.map((subArea) => subArea.name)).toEqual(['Body']);
  });

  it('refuses a template past the area limit and leaves everything as it was', async () => {
    for (let index = 0; index < LIFE_AREA_LIMIT - 1; index += 1) await areas.create(writerId, { name: `Area ${index}` });
    await expectApiError(templates.apply(writerId, { language: 'fr', areas: fullExample() }), BadRequestException, 'LIFE_AREA_LIMIT_REACHED');
    expect((await areas.list(writerId)).areas).toHaveLength(LIFE_AREA_LIMIT - 1);
  });

  it('takes back what it created while empty, keeping metrics with values and anything added since', async () => {
    const added = await templates.apply(writerId, { language: 'es', areas: [{ key: 'life', metrics: ['happiness', 'outlook-general'] }, { key: 'work', metrics: ['stress'] }] });
    const { areas: [life, work] } = await areas.list(writerId);
    expect([life.name, work.name]).toEqual(['Vida', 'Trabajo']);
    await values.set(writerId, added.metricIds[0], '2026-01', { value: 3 });
    await metrics.create(writerId, work.id, { name: 'Mine', type: 'rating', frequency: 'month' });

    await expect(templates.undo(otherId, added)).resolves.toEqual({ removedAreas: 0, removedSubAreas: 0, removedMetrics: 0, removedScales: 0, removedLogs: 0, keptMetrics: 0, keptLogs: 0 });
    await expect(templates.undo(writerId, added)).resolves.toMatchObject({ removedAreas: 0, removedSubAreas: 1, removedMetrics: 2, keptMetrics: 1 });

    const left = await areas.list(writerId);
    expect(left.areas.map((area) => [area.name, area.metricCount])).toEqual([['Vida', 1], ['Trabajo', 1]]);
    expect((await metrics.describeArea(writerId, life.id)).subAreas).toEqual([]);

    await expect(templates.undo(writerId, { ...added, metricIds: [] })).resolves.toMatchObject({ removedAreas: 0 });
    const again = await templates.apply(writerId, { language: 'en', areas: [{ key: 'passions', metrics: [] }] });
    await expect(templates.undo(writerId, again)).resolves.toEqual({ removedAreas: 1, removedSubAreas: 0, removedMetrics: 0, removedScales: 0, removedLogs: 0, keptMetrics: 0, keptLogs: 0 });
  });

  it('takes back the logs it created while they hold no item, and the area once it holds nothing', async () => {
    const added = await templates.apply(writerId, { language: 'en', areas: [{ key: 'activities', metrics: [], logs: ['festivals', 'books'] }] });
    expect(added.logIds).toHaveLength(2);
    await dataSource.query(`INSERT INTO life_log_items (log_id, title) VALUES ($1, 'Dune')`, [added.logIds[1]]);

    await expect(templates.undo(writerId, added)).resolves.toMatchObject({ removedLogs: 1, keptLogs: 1, removedAreas: 0 });
    expect(((await dataSource.query('SELECT name FROM life_logs')) as { name: string }[]).map((log) => log.name)).toEqual(['Books']);
    await dataSource.query('DELETE FROM life_log_items');
    await expect(templates.undo(writerId, added)).resolves.toMatchObject({ removedLogs: 1, removedAreas: 1 });
  });

  it('adds a ready-made log with its fields to an area, keeps one of that name, and refuses an unknown key or someone else’s area', async () => {
    const work = await areas.create(writerId, { name: 'Travail' });
    const added = await templates.addReadyLog(writerId, { areaId: work.id, key: 'films', language: 'fr' });
    expect(added.logIds).toHaveLength(1);
    const fields = (await dataSource.query('SELECT l.name AS log, f.name, f.type FROM life_logs l JOIN life_log_fields f ON f.log_id = l.id WHERE l.id = $1 ORDER BY f.position', [added.logIds[0]])) as { log: string; name: string; type: string }[];
    expect(fields.map((field) => [field.log, field.name, field.type])).toEqual([['Films', 'Réalisation', 'text'], ['Films', 'Où', 'choice'], ['Films', 'Avec', 'choice'], ['Films', 'Note', 'rating']]);
    await expect(templates.addReadyLog(writerId, { areaId: work.id, key: 'films', language: 'en' })).resolves.toMatchObject({ logIds: [], keptLogs: 1 });
    await expect(templates.addReadyLog(writerId, { areaId: work.id, key: 'trips', language: 'en' })).resolves.toMatchObject({ keptLogs: 0 });
    await expectApiError(templates.addReadyLog(writerId, { areaId: work.id, key: 'nothing', language: 'en' }), BadRequestException, 'LIFE_TEMPLATE_UNKNOWN');
    await expectApiError(templates.addReadyLog(otherId, { areaId: work.id, key: 'films', language: 'en' }), NotFoundException, 'LIFE_AREA_NOT_FOUND');
    await templates.undo(writerId, added);
    expect(Number(((await dataSource.query('SELECT COUNT(*) AS count FROM life_logs WHERE area_id = $1', [work.id])) as { count: string }[])[0]!.count)).toBe(1);
  });

  it('gives a ready-made log’s amounts the writer’s currency once they chose one', async () => {
    const health = await areas.create(writerId, { name: 'Health care' });
    await dataSource.query('INSERT INTO settings (user_id, key, value) VALUES ($1, $2, $3)', [writerId, 'lifeCurrency', 'CHF']);
    const added = await templates.addReadyLog(writerId, { areaId: health.id, key: 'appointments', language: 'en' });
    const units = (await dataSource.query("SELECT f.unit FROM life_log_fields f WHERE f.log_id = $1 AND f.type = 'money'", [added.logIds[0]])) as { unit: string }[];
    expect(units).toEqual([{ unit: 'CHF' }]);
    await dataSource.query('DELETE FROM settings WHERE user_id = $1 AND key = $2', [writerId, 'lifeCurrency']);
  });
});

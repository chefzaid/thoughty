import { NotFoundException } from '@nestjs/common';
import type { DataSource } from 'typeorm';
import { expectApiError } from '@/common/errors/api-error.test-helpers';
import {
  createPostgresTestDatabase,
  describePostgres,
  POSTGRES_SETUP_TIMEOUT_MS,
  type PostgresTestDatabase,
} from '@/database/postgres-test-database.test-helpers';
import { LifeArea, LifeLog, LifeLogField, LifeMetric, LifeScale, LifeSubArea, User } from '@/database/entities';
import { LifeAreasService } from './life-areas.service';
import { LifeLogsService } from './life-logs.service';
import { LifeMetricsService } from './life-metrics.service';
import { LifeTemplateFileService } from './life-template-file.service';
import { LifeTemplatesService } from './life-templates.service';

/** Template files on PostgreSQL: a writer's setup written by name, and another writer's import of it, undone. */
describePostgres('PostgreSQL Life ERP template files', () => {
  let database: PostgresTestDatabase;
  let dataSource: DataSource;
  let areas: LifeAreasService;
  let templates: LifeTemplatesService;
  let files: LifeTemplateFileService;
  let writerId: number;
  let otherId: number;

  beforeAll(async () => {
    database = await createPostgresTestDatabase();
    dataSource = database.dataSource;
    areas = new LifeAreasService(dataSource.getRepository(LifeArea), dataSource.getRepository(LifeSubArea));
    const metrics = new LifeMetricsService(dataSource.getRepository(LifeMetric), areas);
    const logs = new LifeLogsService(dataSource.getRepository(LifeLog), dataSource.getRepository(LifeLogField), areas);
    templates = new LifeTemplatesService(dataSource.getRepository(LifeArea));
    files = new LifeTemplateFileService(
      dataSource.getRepository(LifeArea), dataSource.getRepository(LifeSubArea), dataSource.getRepository(LifeScale), metrics, logs, templates,
    );
  }, POSTGRES_SETUP_TIMEOUT_MS);
  afterAll(async () => { await database?.drop(); });

  beforeEach(async () => {
    await dataSource.query('TRUNCATE users RESTART IDENTITY CASCADE');
    const users = dataSource.getRepository(User);
    writerId = (await users.save({ username: 'writer', email: 'writer@example.com' })).id;
    otherId = (await users.save({ username: 'other', email: 'other@example.com' })).id;
  });

  const fullExample = () => templates.list('en').templates.find((template) => template.key === 'full-example')!.areas;

  it('writes the full example as a file another writer imports as the same setup, a second time keeping it all, and undoes', async () => {
    await templates.apply(writerId, { language: 'en', areas: fullExample() });
    const file = await files.exportFile(writerId);
    expect([file.format, file.version]).toEqual(['thoughty-life-template', 1]);
    expect(file.areas.map((area) => area.name)).toEqual(['Life', 'Health', 'Work', 'Passions', 'Socials', 'Workout', 'Finances', 'Assets', 'Travels', 'Activities', 'Goods']);
    const metricsOf = (name: string) => file.areas.find((area) => area.name === name)!.metrics;
    expect(metricsOf('Finances').some((metric) => metric.type === 'log' && metric.log?.log === 'Trips')).toBe(true);
    expect(file.areas.flatMap((area) => area.metrics).some((metric) => metric.type === 'formula' && /\[[^\]]+\]/.test(metric.formula ?? ''))).toBe(true);
    expect(JSON.stringify(file)).not.toMatch(/"id"|"areaId"|"items"|"values"/);

    const imported = await files.importFile(otherId, file);
    expect(imported.areaIds).toHaveLength(11);
    expect(await files.exportFile(otherId)).toEqual(file);
    await expect(files.importFile(otherId, file)).resolves.toMatchObject({ areaIds: [], metricIds: [], logIds: [], keptAreas: 11 });

    const health = (await areas.list(writerId)).areas.find((area) => area.name === 'Health')!;
    expect((await files.exportFile(writerId, health.id)).areas.map((area) => area.name)).toEqual(['Health']);
    await expectApiError(files.exportFile(otherId, health.id), NotFoundException, 'LIFE_AREA_NOT_FOUND');

    await templates.undo(otherId, imported);
    expect((await areas.list(otherId)).areas).toEqual([]);
  });

  it('imports a hand-written file with defaults, its sub-areas, a formula by names, and nothing of an archived area on export', async () => {
    await files.importFile(writerId, {
      format: 'thoughty-life-template',
      version: 1,
      areas: [{
        name: 'Money',
        subAreas: [],
        metrics: [
          { name: 'Income', type: 'number', frequency: 'month', subArea: 'Flows', unit: '€', minValue: 0, scale: null, log: null },
          { name: 'Savings', type: 'number', frequency: 'month', subArea: 'Flows', unit: '€', minValue: 0, scale: null, log: null },
          { name: 'Savings rate', type: 'formula', frequency: 'month', subArea: null, formula: 'round([Savings] / [Income] * 100, 1)', unit: '%', scale: null, log: null },
        ],
        logs: [{ name: 'Purchases', icon: null, fields: [{ name: 'Cost', type: 'money', unit: '€' }] }],
      }],
    } as never);
    const [money] = (await files.exportFile(writerId)).areas;
    expect(money).toMatchObject({ name: 'Money', icon: null, color: null, description: null, subAreas: ['Flows'] });
    expect(money!.metrics.map((metric) => [metric.name, metric.type, metric.subArea, metric.formula])).toEqual([
      ['Income', 'number', 'Flows', null], ['Savings', 'number', 'Flows', null], ['Savings rate', 'formula', null, 'round([Savings] / [Income] * 100, 1)'],
    ]);
    expect(money!.logs).toEqual([{ name: 'Purchases', icon: null, fields: [expect.objectContaining({ name: 'Cost', type: 'money', unit: '€' })] }]);

    const listed = (await areas.list(writerId)).areas;
    await areas.update(writerId, listed[0]!.id, { archived: true });
    expect((await files.exportFile(writerId)).areas).toEqual([]);
  });
});

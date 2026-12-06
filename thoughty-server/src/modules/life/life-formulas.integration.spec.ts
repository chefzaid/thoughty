import { BadRequestException, ConflictException } from '@nestjs/common';
import type { DataSource } from 'typeorm';
import { expectApiError } from '@/common/errors/api-error.test-helpers';
import {
  createPostgresTestDatabase,
  describePostgres,
  POSTGRES_SETUP_TIMEOUT_MS,
  type PostgresTestDatabase,
} from '@/database/postgres-test-database.test-helpers';
import { LifeArea, LifeMetric, LifeMetricValue, LifeSubArea, User } from '@/database/entities';
import { LifeAreasService } from './life-areas.service';
import { LifeCountersService } from './life-counters';
import { LifeLogFeedsService } from './life-log-feeds';
import { collectLifeErpForDownload } from './life-download';
import { LifeMetricsService } from './life-metrics.service';
import { LifeTemplatesService } from './life-templates.service';
import { LifeValuesService } from './life-values.service';
import { WritersCalendarService } from '@/modules/writers-calendar';

describePostgres('PostgreSQL Life ERP formulas', () => {
  let database: PostgresTestDatabase;
  let dataSource: DataSource;
  let areas: LifeAreasService;
  let metrics: LifeMetricsService;
  let values: LifeValuesService;
  let templates: LifeTemplatesService;
  let writerId: number;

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
    writerId = (await dataSource.getRepository(User).save({ username: 'writer', email: 'writer@example.com' })).id;
  });

  const inputsOf = async (metricId: number) =>
    ((await dataSource.query('SELECT input_metric_id AS id FROM life_metric_inputs WHERE metric_id = $1 ORDER BY input_metric_id', [metricId])) as { id: number }[]).map((row) => row.id);

  it('keeps a formula with what it reads, refuses loops, typed values and letting an input go, and is in the download', async () => {
    const area = await areas.create(writerId, { name: 'Finances' });
    const other = await areas.create(writerId, { name: 'Health' });
    const income = await metrics.create(writerId, area.id, { name: 'Income', type: 'number', frequency: 'month' });
    const savings = await metrics.create(writerId, area.id, { name: 'Savings', type: 'number', frequency: 'month' });
    const weight = await metrics.create(writerId, other.id, { name: 'Weight', type: 'number', frequency: 'month' });
    await values.set(writerId, income.id, '2026-03', { value: 2000 });

    const rate = await metrics.create(writerId, area.id, {
      name: 'Savings rate', type: 'formula', frequency: 'month', unit: '%', formula: `ratio({${savings.id}}, {${income.id}}) * 100`,
    });
    expect(rate).toMatchObject({ type: 'formula', unit: '%', checkIn: false, valueCount: 0 });
    expect(await inputsOf(rate.id)).toEqual([income.id, savings.id]);
    const yearly = await metrics.create(writerId, area.id, { name: 'Yearly rate', type: 'formula', frequency: 'year', formula: `average({${rate.id}})` });

    // A metric that is not the writer's, a monthly one read bare by a yearly formula, and a loop are refused
    await expectApiError(metrics.create(writerId, area.id, { name: 'Odd', type: 'formula', frequency: 'month', formula: `{${weight.id + 100}}` }), BadRequestException, 'LIFE_FORMULA_INVALID');
    await expectApiError(metrics.update(writerId, yearly.id, { formula: `{${rate.id}} * 2` }), BadRequestException, 'LIFE_FORMULA_INVALID');
    await expectApiError(metrics.update(writerId, rate.id, { formula: `{${yearly.id}} + {${income.id}}` }), BadRequestException, 'LIFE_FORMULA_LOOP');

    await expectApiError(values.set(writerId, rate.id, '2026-03', { value: 12 }), ConflictException, 'LIFE_FORMULA_CALCULATED');
    await expectApiError(metrics.delete(writerId, income.id), ConflictException, 'LIFE_METRIC_USED_IN_FORMULA');
    await expectApiError(metrics.update(writerId, savings.id, { frequency: 'year' }), ConflictException, 'LIFE_METRIC_USED_IN_FORMULA');
    await expect(metrics.update(writerId, savings.id, { name: 'Saved' })).resolves.toMatchObject({ name: 'Saved' });

    const [download] = await collectLifeErpForDownload(dataSource, writerId);
    const kept = (download.metrics as { name: string; formula: string | null; values: unknown[] }[]).find((metric) => metric.name === 'Savings rate');
    expect(kept).toMatchObject({ formula: `ratio({${savings.id}}, {${income.id}}) * 100`, values: [] });

    // Once the formula reads something else, the input can go; a formula turned into a number lets its inputs go
    await metrics.update(writerId, rate.id, { formula: `{${savings.id}} / 10` });
    expect(await inputsOf(rate.id)).toEqual([savings.id]);
    await expect(metrics.delete(writerId, income.id)).resolves.toEqual({ success: true });
    await expectApiError(metrics.update(writerId, rate.id, { type: 'number' }), ConflictException, 'LIFE_METRIC_USED_IN_FORMULA');
    await metrics.update(writerId, yearly.id, { type: 'number' });
    await metrics.update(writerId, rate.id, { type: 'number' });
    expect(await inputsOf(rate.id)).toEqual([]);
    expect((await metrics.describeArea(writerId, area.id)).metrics.map((metric) => metric.formula)).toEqual([null, null, null]);

    // The area goes with its formulas and what they read
    await metrics.update(writerId, rate.id, { type: 'formula', formula: `{${savings.id}} * 2` });
    await areas.delete(writerId, area.id);
    expect(await dataSource.query('SELECT * FROM life_metric_inputs')).toEqual([]);
  });

  it('adds a template’s formula after the metrics it reads, which come with it', async () => {
    const result = await templates.apply(writerId, { language: 'fr', areas: [{ key: 'finances', metrics: ['savings-rate'] }] });

    const [area] = (await areas.list(writerId)).areas;
    const { metrics: added } = await metrics.describeArea(writerId, area.id);
    expect(added.map((metric) => [metric.name, metric.type])).toEqual([['Revenus', 'number'], ['Épargne', 'number'], ['Taux d’épargne', 'formula']]);
    const [revenus, epargne, taux] = added;
    expect(taux).toMatchObject({ formula: `ratio({${epargne.id}}, {${revenus.id}}) * 100`, unit: '%', checkIn: false });
    expect(await inputsOf(taux.id)).toEqual([revenus.id, epargne.id]);

    // Taking it back removes the formula with the rest, nothing holding values
    await expect(templates.undo(writerId, result)).resolves.toMatchObject({ removedMetrics: 3, removedAreas: 1 });
  });
});

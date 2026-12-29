import { NotFoundException } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { expectApiError } from '@/common/errors/api-error.test-helpers';
import { LifeTemplateFileDto, type LifeLogResponseDto, type LifeMetricResponseDto } from './dto';
import { buildLogTemplateFile, buildTemplateFile, templateFileAreas, type TemplateFileSource } from './life-template-file';
import { LifeTemplateFileService } from './life-template-file.service';

const metric = (fields: Partial<LifeMetricResponseDto>): LifeMetricResponseDto => ({
  id: 1, areaId: 1, subAreaId: null, name: 'Happiness', helpText: null, type: 'rating', frequency: 'month', direction: 'higher', minValue: 1, maxValue: 5,
  unit: null, labels: [], scaleId: null, formula: null, logId: null, logFieldId: null, plannedDays: [], archived: false, position: 0, ...fields,
}) as LifeMetricResponseDto;
const trips = { id: 9, areaId: 2, name: 'Trips', icon: '🧳', archived: false, position: 0, fields: [{ id: 31, name: 'Cost', type: 'money', minValue: 0, maxValue: null, unit: '€', labels: [], position: 0 }] } as unknown as LifeLogResponseDto;

const source = (overrides: Partial<TemplateFileSource> = {}): TemplateFileSource => ({
  areas: [{ id: 1, name: 'Life', icon: '🌱', color: '#2A9D8F', description: null }],
  allAreas: [{ id: 1, name: 'Life' }, { id: 2, name: 'Travels' }],
  subAreas: [{ id: 5, areaId: 1, name: 'Mind' }],
  metrics: [
    metric({ id: 1, subAreaId: 5, scaleId: 3 }),
    metric({ id: 2, name: 'Stress', position: 1 }),
    metric({ id: 3, name: 'Calm', type: 'formula', formula: '{1} - {2}', minValue: null, maxValue: null, position: 2 }),
    metric({ id: 4, name: 'Mixed', type: 'formula', formula: '{1} + {99}', position: 3 }),
    metric({ id: 5, name: 'Trip costs', type: 'log', logId: 9, logFieldId: 31, frequency: 'year', position: 4 }),
    metric({ id: 6, name: 'Hikes', type: 'counter', position: 5 }),
    metric({ id: 7, name: 'Old', archived: true, position: 6 }),
    metric({ id: 99, areaId: 2, name: 'Elsewhere' }),
  ],
  logs: [trips, { ...trips, id: 10, areaId: 1, name: 'Books', icon: null, fields: [] }],
  scales: [{ id: 3, name: 'Quality' }],
  ...overrides,
});

describe('template files', () => {
  it('writes an area by names: its sub-areas, scales, formulas and logs, a formula of another area’s as a number, without counters or archived metrics', () => {
    const file = buildTemplateFile(source());
    expect([file.format, file.version]).toEqual(['thoughty-life-template', 1]);
    const [life] = file.areas;
    expect(life).toMatchObject({ name: 'Life', icon: '🌱', color: '#2A9D8F', description: null, subAreas: ['Mind'] });
    expect(life!.metrics.map((each) => [each.name, each.type, each.subArea, each.scale, each.formula, each.log])).toEqual([
      ['Happiness', 'rating', 'Mind', 'Quality', null, null],
      ['Stress', 'rating', null, null, null, null],
      ['Calm', 'formula', null, null, '[Happiness] - [Stress]', null],
      ['Mixed', 'number', null, null, null, null],
      ['Trip costs', 'log', null, null, null, { area: 'Travels', log: 'Trips', field: 'Cost' }],
    ]);
    expect(life!.logs).toEqual([{ name: 'Books', icon: null, fields: [] }]);
  });

  it('reads a file’s areas as the catalogue’s, keyed by place, with every sub-area a metric names', () => {
    const [area] = templateFileAreas({
      format: 'thoughty-life-template', version: 1,
      areas: [{ name: 'Money', icon: null, color: null, description: null, subAreas: ['Flows'], metrics: [{ name: 'Gifts', type: 'number', frequency: 'year', subArea: 'Giving', scale: null, log: null }], logs: [{ name: 'Purchases', icon: null, fields: [{ name: 'Cost', type: 'money' }] }] }],
    } as LifeTemplateFileDto);
    expect(area).toMatchObject({ key: 'file-0', name: 'Money', icon: '', color: '', description: '', subAreas: [{ key: 'Flows', name: 'Flows' }, { key: 'Giving', name: 'Giving' }] });
    expect(area!.metrics[0]).toMatchObject({ key: 'metric-0', subArea: 'Giving', direction: 'higher', minValue: null, labels: [], formula: null, inputs: [], plannedDays: [] });
    expect(area!.logs[0]).toMatchObject({ key: 'log-0', icon: '', fields: [{ key: 'field-0', name: 'Cost', type: 'money', minValue: null, unit: null, labels: [] }] });
  });

  it('takes only a template file of version 1, without counters, within the lengths', async () => {
    const errors = async (body: unknown) => (await validate(plainToInstance(LifeTemplateFileDto, body))).map((error) => error.property);
    const area = { name: 'Life', subAreas: [], metrics: [{ name: 'Joy', type: 'rating', frequency: 'month' }], logs: [] };
    await expect(errors({ format: 'thoughty-life-template', version: 1, areas: [area] })).resolves.toEqual([]);
    await expect(errors({ format: 'other', version: 2, areas: [area] })).resolves.toEqual(['format', 'version']);
    await expect(errors({ format: 'thoughty-life-template', version: 1, areas: [{ ...area, metrics: [{ name: 'Hikes', type: 'counter', frequency: 'month' }] }] })).resolves.toEqual(['areas']);
    await expect(errors({ format: 'thoughty-life-template', version: 1, areas: [{ ...area, name: 'x'.repeat(51) }] })).resolves.toEqual(['areas']);
    await expect(errors({ format: 'thoughty-life-template', version: 1, areas: 'all' })).resolves.toEqual(['areas']);
  });

  it('writes a single log on its own as a valid template file inside its parent area, and refuses another writer’s log', async () => {
    const file = buildLogTemplateFile({ id: 2, name: 'Travels', icon: '✈️', color: '#3A86FF', description: null }, trips);
    expect(file).toEqual({
      format: 'thoughty-life-template',
      version: 1,
      areas: [{
        name: 'Travels',
        icon: '✈️',
        color: '#3A86FF',
        description: null,
        subAreas: [],
        metrics: [],
        logs: [{ name: 'Trips', icon: '🧳', fields: [{ name: 'Cost', type: 'money', minValue: 0, maxValue: null, unit: '€', labels: [] }] }],
      }],
    });
    expect((await validate(plainToInstance(LifeTemplateFileDto, file)))).toEqual([]);

    const areaRepo = { find: jest.fn().mockResolvedValue([{ id: 2, name: 'Travels', icon: '✈️', color: '#3A86FF', description: null, archivedAt: null }]) };
    const logsService = { listAll: jest.fn().mockResolvedValue([trips]) };
    const service = new LifeTemplateFileService(areaRepo as never, {} as never, {} as never, {} as never, logsService as never, {} as never);
    await expect(service.exportFile(7, undefined, 9)).resolves.toEqual(file);
    await expectApiError(service.exportFile(7, undefined, 999), NotFoundException, 'LIFE_LOG_NOT_FOUND');
  });
});

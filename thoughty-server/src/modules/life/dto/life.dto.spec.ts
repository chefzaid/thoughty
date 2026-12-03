import { invalidPropertiesLikeApi, parseLikeApi } from '@/common/validation/dto-validation.test-helpers';
import { CreateLifeAreaDto, CreateLifeSubAreaDto, ReorderLifeItemsDto, UpdateLifeAreaDto } from './life-areas.dto';
import { CreateLifeMetricDto, UpdateLifeMetricDto } from './life-metrics.dto';
import { SetLifeValueDto } from './life-values.dto';
import { ApplyLifeTemplateDto, LifeTemplateAddedDto, LifeTemplatesQueryDto } from './life-templates.dto';

describe('life area DTOs', () => {
  it('takes a name with an optional icon, colour and description, trimmed, empty text read as none', async () => {
    await expect(parseLikeApi(CreateLifeAreaDto, { name: ' Health ', icon: '  ', color: ' #2a9d8f ', description: ' Body ' }))
      .resolves.toMatchObject({ name: 'Health', icon: null, color: '#2A9D8F', description: 'Body' });
    await expect(invalidPropertiesLikeApi(CreateLifeAreaDto, { name: 'Work', icon: null, color: null, description: null })).resolves.toEqual([]);
  });

  it.each([
    ['name', ''],
    ['name', 'x'.repeat(51)],
    ['icon', 'x'.repeat(17)],
    ['color', 'teal'],
    ['description', 'x'.repeat(501)],
  ])('refuses an invalid %s', async (property, value) => {
    await expect(invalidPropertiesLikeApi(CreateLifeAreaDto, { name: 'Health', [property]: value })).resolves.toEqual([property]);
  });

  it('archives with a boolean and changes any field alone, nothing else', async () => {
    await expect(invalidPropertiesLikeApi(UpdateLifeAreaDto, { archived: true })).resolves.toEqual([]);
    await expect(invalidPropertiesLikeApi(UpdateLifeAreaDto, { archived: 'yes' })).resolves.toEqual(['archived']);
    await expect(invalidPropertiesLikeApi(UpdateLifeAreaDto, { userId: 2 })).resolves.toEqual(['userId']);
  });

  it('orders whole ids and names a sub-area', async () => {
    await expect(invalidPropertiesLikeApi(ReorderLifeItemsDto, { ids: [3, 1, 2] })).resolves.toEqual([]);
    await expect(invalidPropertiesLikeApi(ReorderLifeItemsDto, { ids: [1.5] })).resolves.toEqual(['ids']);
    await expect(invalidPropertiesLikeApi(ReorderLifeItemsDto, { ids: '1,2' })).resolves.toEqual(['ids']);
    await expect(invalidPropertiesLikeApi(CreateLifeSubAreaDto, { name: '   ' })).resolves.toEqual(['name']);
  });
});

describe('life metric DTOs', () => {
  const rating = { name: 'Happiness', type: 'rating', frequency: 'month' };

  it('takes a rating or a number, monthly or yearly, with its scale, words, unit, help and direction', async () => {
    await expect(invalidPropertiesLikeApi(CreateLifeMetricDto, rating)).resolves.toEqual([]);
    await expect(invalidPropertiesLikeApi(CreateLifeMetricDto, {
      ...rating, minValue: 0, maxValue: 10, labels: [{ value: 10, label: 'Best' }], helpText: '10 = best', direction: 'lower', subAreaId: 7,
    })).resolves.toEqual([]);
    await expect(invalidPropertiesLikeApi(CreateLifeMetricDto, {
      name: 'Weight', type: 'number', frequency: 'year', minValue: '0.5', maxValue: null, unit: 'kg', subAreaId: null,
    })).resolves.toEqual([]);
  });

  it.each([
    ['type', 'stars'],
    ['type', 'counter'],
    ['type', 'formula'],
    ['frequency', 'hour'],
    ['frequency', 'decade'],
    ['direction', 'up'],
    ['minValue', ''],
    ['maxValue', 'ten'],
    ['maxValue', 1e13],
    ['unit', 'x'.repeat(21)],
    ['helpText', 'x'.repeat(501)],
    ['subAreaId', 1.5],
  ])('refuses an invalid %s (%p)', async (property, value) => {
    await expect(invalidPropertiesLikeApi(CreateLifeMetricDto, { ...rating, [property]: value })).resolves.toEqual([property]);
  });

  it('refuses a word without text or on a decimal value', async () => {
    await expect(invalidPropertiesLikeApi(CreateLifeMetricDto, { ...rating, labels: [{ value: 1, label: '' }] })).resolves.toEqual(['labels.0.label']);
    await expect(invalidPropertiesLikeApi(CreateLifeMetricDto, { ...rating, labels: [{ value: 1.5, label: 'Half' }] })).resolves.toEqual(['labels.0.value']);
  });

  it('lets an update change one field, or archive the metric', async () => {
    await expect(invalidPropertiesLikeApi(UpdateLifeMetricDto, {})).resolves.toEqual([]);
    await expect(invalidPropertiesLikeApi(UpdateLifeMetricDto, { archived: false, name: 'Joy' })).resolves.toEqual([]);
    await expect(invalidPropertiesLikeApi(UpdateLifeMetricDto, { areaId: 4 })).resolves.toEqual(['areaId']);
  });
});

describe('life value DTO', () => {
  it('takes a number, zero included, or not applicable', async () => {
    await expect(invalidPropertiesLikeApi(SetLifeValueDto, { value: 0 })).resolves.toEqual([]);
    await expect(invalidPropertiesLikeApi(SetLifeValueDto, { value: '72.5' })).resolves.toEqual([]);
    await expect(invalidPropertiesLikeApi(SetLifeValueDto, { notApplicable: true })).resolves.toEqual([]);
    await expect(invalidPropertiesLikeApi(SetLifeValueDto, { value: null, notApplicable: true })).resolves.toEqual([]);
  });

  it('needs a value unless not applicable', async () => {
    await expect(invalidPropertiesLikeApi(SetLifeValueDto, {})).resolves.toEqual(['value']);
    await expect(invalidPropertiesLikeApi(SetLifeValueDto, { value: null })).resolves.toEqual(['value']);
    await expect(invalidPropertiesLikeApi(SetLifeValueDto, { value: '' })).resolves.toEqual(['value']);
    await expect(invalidPropertiesLikeApi(SetLifeValueDto, { value: 4, notApplicable: 'no' })).resolves.toEqual(['notApplicable']);
  });

  it('takes a text metric’s words, trimmed, in place of a value', async () => {
    await expect(parseLikeApi(SetLifeValueDto, { text: '  New job ' })).resolves.toMatchObject({ text: 'New job' });
    await expect(invalidPropertiesLikeApi(SetLifeValueDto, { text: 'Moved' })).resolves.toEqual([]);
    await expect(invalidPropertiesLikeApi(SetLifeValueDto, { text: '   ' })).resolves.toEqual(['text']);
    await expect(invalidPropertiesLikeApi(SetLifeValueDto, { text: 'x'.repeat(501) })).resolves.toEqual(['text']);
    await expect(invalidPropertiesLikeApi(SetLifeValueDto, { text: 3 })).resolves.toEqual(['text']);
  });
});

describe('life template DTOs', () => {
  const choice = { key: 'life', metrics: ['happiness', 'outlook-general'] };

  it('reads the language of the catalogue, English when left out', async () => {
    await expect(invalidPropertiesLikeApi(LifeTemplatesQueryDto, {}, 'query')).resolves.toEqual([]);
    await expect(invalidPropertiesLikeApi(LifeTemplatesQueryDto, { language: 'es' }, 'query')).resolves.toEqual([]);
    await expect(invalidPropertiesLikeApi(LifeTemplatesQueryDto, { language: 'de' }, 'query')).resolves.toEqual(['language']);
  });

  it('applies areas by key, each with metric keys and metrics of the writer’s own, trimmed', async () => {
    const parsed = await parseLikeApi(ApplyLifeTemplateDto, {
      language: 'fr', areas: [{ ...choice, newMetrics: [{ name: ' Gratitude ', type: 'rating', frequency: 'month' }] }, { key: 'work', metrics: [] }],
    });
    expect(parsed.areas[0].newMetrics?.[0].name).toBe('Gratitude');
    await expect(invalidPropertiesLikeApi(ApplyLifeTemplateDto, { language: 'en', areas: [choice] })).resolves.toEqual([]);
  });

  it.each([
    [{ language: 'de', areas: [choice] }, ['language']],
    [{ language: 'en', areas: [] }, ['areas']],
    [{ language: 'en', areas: [{ key: 'Life!', metrics: [] }] }, ['areas.0.key']],
    [{ language: 'en', areas: [{ key: 'life', metrics: ['x'.repeat(41)] }] }, ['areas.0.metrics']],
    [{ language: 'en', areas: [{ ...choice, newMetrics: [{ name: '', type: 'rating', frequency: 'month' }] }] }, ['areas.0.newMetrics.0.name']],
    [{ language: 'en', areas: [{ ...choice, newMetrics: [{ name: 'Steps', type: 'counter', frequency: 'hour' }] }] }, ['areas.0.newMetrics.0.type', 'areas.0.newMetrics.0.frequency']],
    [{ language: 'en', areas: [{ ...choice, newMetrics: [{ name: 'Program', type: 'choice', frequency: 'week' }] }] }, ['areas.0.newMetrics.0.type']],
  ])('refuses %j', async (body, invalid) => {
    await expect(invalidPropertiesLikeApi(ApplyLifeTemplateDto, body)).resolves.toEqual(invalid);
  });

  it('takes back whole ids only', async () => {
    await expect(invalidPropertiesLikeApi(LifeTemplateAddedDto, { areaIds: [1], subAreaIds: [], metricIds: [2, 3] })).resolves.toEqual([]);
    await expect(invalidPropertiesLikeApi(LifeTemplateAddedDto, { areaIds: ['one'], subAreaIds: [], metricIds: [1.5] })).resolves.toEqual(['areaIds', 'metricIds']);
  });
});

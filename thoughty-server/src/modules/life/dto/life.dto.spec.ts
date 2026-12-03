import { invalidPropertiesLikeApi, parseLikeApi } from '@/common/validation/dto-validation.test-helpers';
import { CreateLifeAreaDto, CreateLifeSubAreaDto, ReorderLifeItemsDto, UpdateLifeAreaDto } from './life-areas.dto';
import { CreateLifeMetricDto, UpdateLifeMetricDto } from './life-metrics.dto';
import { SetLifeValueDto } from './life-values.dto';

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
    ['type', 'text'],
    ['frequency', 'week'],
    ['frequency', 'day'],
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
});

import { invalidPropertiesLikeApi, parseLikeApi } from '@/common/validation/dto-validation.test-helpers';
import { LIFE_VALUE_BATCH_LIMIT, SetLifeValuesDto } from './life-value-batch.dto';

describe('SetLifeValuesDto', () => {
  it('takes 1 to 200 cells, each a metric and a period with a value, a text, not applicable or nothing', async () => {
    const cells = [
      { metricId: 12, period: '2026-03', value: 4 },
      { metricId: 12, period: '2026-04', value: '2.5' },
      { metricId: 14, period: '2026', text: '  Moved ' },
      { metricId: 12, period: '2026-05', notApplicable: true },
      { metricId: 12, period: '2026-06' },
      { metricId: 12, period: '2026-07', value: null, text: null },
    ];
    await expect(invalidPropertiesLikeApi(SetLifeValuesDto, { cells })).resolves.toEqual([]);
    const parsed = await parseLikeApi(SetLifeValuesDto, { cells });
    expect(parsed.cells[2]).toMatchObject({ text: 'Moved' });
    expect(parsed.cells[1]).toMatchObject({ value: 2.5 });
    await expect(invalidPropertiesLikeApi(SetLifeValuesDto, { cells: Array.from({ length: LIFE_VALUE_BATCH_LIMIT }, (_, index) => ({ metricId: 1, period: String(1900 + index) })) }))
      .resolves.toEqual([]);
  });

  it.each([
    ['no cell', { cells: [] }, 'cells'],
    ['too many cells', { cells: Array.from({ length: LIFE_VALUE_BATCH_LIMIT + 1 }, () => ({ metricId: 1, period: '2026' })) }, 'cells'],
    ['no list', { cells: 'all' }, 'cells'],
    ['a metric that is not an id', { cells: [{ metricId: 0, period: '2026' }] }, 'cells.0.metricId'],
    ['a period too long', { cells: [{ metricId: 1, period: '2026-03-01-02' }] }, 'cells.0.period'],
    ['a value that is not a number', { cells: [{ metricId: 1, period: '2026', value: 'four' }] }, 'cells.0.value'],
    ['a value too large', { cells: [{ metricId: 1, period: '2026', value: 1e13 }] }, 'cells.0.value'],
    ['an empty text', { cells: [{ metricId: 1, period: '2026', text: '  ' }] }, 'cells.0.text'],
    ['a text too long', { cells: [{ metricId: 1, period: '2026', text: 'x'.repeat(501) }] }, 'cells.0.text'],
    ['not applicable as a word', { cells: [{ metricId: 1, period: '2026', notApplicable: 'yes' }] }, 'cells.0.notApplicable'],
    ['another property', { cells: [{ metricId: 1, period: '2026', userId: 2 }] }, 'cells.0.userId'],
  ])('refuses %s', async (_name, body, property) => {
    await expect(invalidPropertiesLikeApi(SetLifeValuesDto, body)).resolves.toEqual([property]);
  });
});

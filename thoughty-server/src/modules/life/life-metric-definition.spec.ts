import { BadRequestException } from '@nestjs/common';
import { expectApiError } from '@/common/errors/api-error.test-helpers';
import { definitionOf, numberOf, resolveDefinition, valueFits, type LifeMetricDefinition } from './life-metric-definition';

const rating: LifeMetricDefinition = { type: 'rating', minValue: 1, maxValue: 5, unit: null, labels: [{ value: 5, label: 'Excellent' }] };
const weight: LifeMetricDefinition = { type: 'number', minValue: 0, maxValue: null, unit: 'kg', labels: [] };

describe('resolveDefinition', () => {
  it('gives a new rating the 1 to 5 scale and a number no range, the words sorted by value', () => {
    expect(resolveDefinition(null, { name: 'Mood', type: 'rating', frequency: 'month', labels: [{ value: 5, label: 'Top' }, { value: 1, label: 'Low' }] }))
      .toEqual({ type: 'rating', minValue: 1, maxValue: 5, unit: null, labels: [{ value: 1, label: 'Low' }, { value: 5, label: 'Top' }] });
    expect(resolveDefinition(null, { name: 'Weight', type: 'number', frequency: 'year', unit: 'kg' }))
      .toEqual({ type: 'number', minValue: null, maxValue: null, unit: 'kg', labels: [] });
  });

  it('keeps what a change leaves out, and starts a new type from its defaults', () => {
    expect(resolveDefinition(rating, { maxValue: 10 })).toEqual({ ...rating, maxValue: 10 });
    expect(resolveDefinition(rating, { type: 'number' })).toEqual({ type: 'number', minValue: null, maxValue: null, unit: null, labels: [] });
    expect(resolveDefinition(weight, { type: 'rating' })).toEqual({ type: 'rating', minValue: 1, maxValue: 5, unit: null, labels: [] });
    expect(resolveDefinition(weight, { unit: null, maxValue: 300 })).toEqual({ ...weight, unit: null, maxValue: 300 });
  });

  it('drops a unit given to a rating', () => {
    expect(resolveDefinition(null, { name: 'Mood', type: 'rating', frequency: 'month', unit: 'stars' }).unit).toBeNull();
  });

  it.each([
    ['a rating without bounds', rating, { minValue: null }],
    ['a rating on decimals', rating, { maxValue: 4.5 }],
    ['an upside-down rating', rating, { minValue: 5, maxValue: 1 }],
    ['a rating of one value', rating, { minValue: 3, maxValue: 3 }],
    ['a rating wider than 100 steps', rating, { minValue: 0, maxValue: 101 }],
    ['a word off the scale', rating, { labels: [{ value: 6, label: 'Off' }] }],
    ['two words for one value', rating, { labels: [{ value: 2, label: 'A' }, { value: 2, label: 'B' }] }],
    ['a word kept off a narrower scale', rating, { maxValue: 4 }],
    ['an upside-down number', weight, { minValue: 10, maxValue: 5 }],
    ['words on a number', weight, { labels: [{ value: 1, label: 'One' }] }],
  ])('refuses %s with LIFE_METRIC_SCALE_INVALID', async (_name, current, changes) => {
    await expectApiError(Promise.resolve().then(() => resolveDefinition(current, changes)), BadRequestException, 'LIFE_METRIC_SCALE_INVALID');
  });
});

describe('valueFits', () => {
  it.each([
    [rating, 1, true],
    [rating, 5, true],
    [rating, 0, false],
    [rating, 6, false],
    [rating, 2.5, false],
    [weight, 0, true],
    [weight, 72.125, true],
    [weight, -1, false],
    [weight, 1e9, true],
    [weight, 0.1234567, false],
    [weight, Number.NaN, false],
    [{ type: 'number', minValue: null, maxValue: 10 } as const, -50, true],
    [{ type: 'number', minValue: null, maxValue: 10 } as const, 11, false],
  ])('%j takes %p: %p', (definition, value, fits) => {
    expect(valueFits(definition, value)).toBe(fits);
  });
});

describe('definitionOf', () => {
  it('reads the stored bounds as numbers', () => {
    expect(definitionOf({ type: 'number', minValue: '0.500000', maxValue: null, unit: 'h', labels: [] }))
      .toEqual({ type: 'number', minValue: 0.5, maxValue: null, unit: 'h', labels: [] });
    expect(numberOf(null)).toBeNull();
  });
});

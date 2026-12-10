import { BadRequestException } from '@nestjs/common';
import { expectApiError } from '@/common/errors/api-error.test-helpers';
import { definitionOf, numberOf, resolveDefinition, resolveRollup, valueFits, type LifeMetricDefinition } from './life-metric-definition';

const rating: LifeMetricDefinition = { type: 'rating', minValue: 1, maxValue: 5, unit: null, labels: [{ value: 5, label: 'Excellent' }] };
const weight: LifeMetricDefinition = { type: 'number', minValue: 0, maxValue: null, unit: 'kg', labels: [] };
const sleep: LifeMetricDefinition = { type: 'duration', minValue: null, maxValue: 24, unit: 'hours', labels: [] };
const program: LifeMetricDefinition = { type: 'choice', minValue: null, maxValue: null, unit: null, labels: [{ value: 2, label: 'Push' }, { value: 1, label: 'Pull' }] };
const fixed = (type: 'boolean' | 'frequency' | 'trend' | 'text', minValue: number | null, maxValue: number | null): LifeMetricDefinition =>
  ({ type, minValue, maxValue, unit: null, labels: [] });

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

  it('gives a rating a step from its lowest value to its highest, in 100 steps at most, words only on its values', () => {
    const halves = resolveDefinition(null, { name: 'Sleep quality', type: 'rating', frequency: 'day', minValue: 1, maxValue: 10, step: 0.5, labels: [{ value: 10, label: 'Best' }] });
    expect(halves).toEqual({ type: 'rating', minValue: 1, maxValue: 10, unit: null, labels: [{ value: 10, label: 'Best' }], step: 0.5 });
    // A change leaving the step out keeps it, and a step of 1 is whole steps
    expect(resolveDefinition(halves, { maxValue: 6, labels: [] })).toEqual({ ...halves, maxValue: 6, labels: [] });
    expect(resolveDefinition(halves, { step: 1 })).toEqual({ type: 'rating', minValue: 1, maxValue: 10, unit: null, labels: [{ value: 10, label: 'Best' }] });
    expect(resolveDefinition(rating, { step: 1 })).toEqual(rating);
    expect(() => resolveDefinition(rating, { step: 0.3 })).toThrow(BadRequestException);
    expect(() => resolveDefinition(rating, { minValue: 0, maxValue: 100, step: 0.5 })).toThrow(BadRequestException);
    expect(() => resolveDefinition(null, { name: 'Odd', type: 'rating', frequency: 'day', minValue: 1, maxValue: 9, step: 2, labels: [{ value: 2, label: 'Off' }] })).toThrow(BadRequestException);
    expect([valueFits(halves, 7.5), valueFits(halves, 7.25), valueFits(halves, 0.5)]).toEqual([true, false, false]);
    expect(definitionOf({ type: 'rating', minValue: '1.000000', maxValue: '10.000000', unit: null, labels: [], step: '0.5000' })).toMatchObject({ step: 0.5 });
  });

  it('counts a duration in hours unless given another unit of time, from zero up', () => {
    expect(resolveDefinition(null, { name: 'Sleep', type: 'duration', frequency: 'day' })).toEqual({ ...sleep, maxValue: null });
    expect(resolveDefinition(sleep, { unit: 'minutes', minValue: 0 })).toEqual({ ...sleep, unit: 'minutes', minValue: 0 });
    expect(resolveDefinition(null, { name: 'Off', type: 'duration', frequency: 'year', unit: 'days' }).unit).toBe('days');
  });

  it('gives yes or no, how often and a trend their fixed scale, and a text none', () => {
    expect(resolveDefinition(null, { name: 'Gym', type: 'boolean', frequency: 'day' })).toEqual(fixed('boolean', 0, 1));
    expect(resolveDefinition(rating, { type: 'frequency', minValue: null, maxValue: null, unit: null, labels: [] })).toEqual(fixed('frequency', 0, 4));
    expect(resolveDefinition(null, { name: 'Skin', type: 'trend', frequency: 'year' })).toEqual(fixed('trend', -2, 2));
    expect(resolveDefinition(null, { name: 'Notes', type: 'text', frequency: 'week' })).toEqual(fixed('text', null, null));
  });

  it('keeps a choice’s options in the order given, each with its own key', () => {
    expect(resolveDefinition(null, { name: 'Program', type: 'choice', frequency: 'month', labels: program.labels })).toEqual(program);
    const renamed = [{ value: 2, label: 'Push day' }, { value: 1, label: 'Pull' }, { value: 3, label: 'Legs' }];
    expect(resolveDefinition(program, { labels: renamed })).toEqual({ ...program, labels: renamed });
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
    ['a duration below zero', sleep, { minValue: -1 }],
    ['a duration in seconds', sleep, { unit: 'seconds' }],
    ['a choice of one option', program, { labels: [{ value: 1, label: 'Only' }] }],
    ['a choice of 21 options', program, { labels: Array.from({ length: 21 }, (_, index) => ({ value: index + 1, label: `O${index}` })) }],
    ['two options with one key', program, { labels: [{ value: 1, label: 'A' }, { value: 1, label: 'B' }] }],
    ['two options with one word', program, { labels: [{ value: 1, label: 'Rest' }, { value: 2, label: 'REST' }] }],
    ['an option key below 1', program, { labels: [{ value: 0, label: 'A' }, { value: 1, label: 'B' }] }],
    ['a range on a choice', program, { maxValue: 3 }],
    ['a range on yes or no', fixed('boolean', 0, 1), { maxValue: 3 }],
    ['a unit on a trend', fixed('trend', -2, 2), { unit: 'pts' }],
    ['words on a text', fixed('text', null, null), { labels: [{ value: 1, label: 'One' }] }],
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
    [{ ...weight, minValue: null, maxValue: 10 }, -50, true],
    [{ ...weight, minValue: null, maxValue: 10 }, 11, false],
    [sleep, 7.5, true],
    [sleep, -0.5, false],
    [{ ...sleep, maxValue: null }, -0.5, false],
    [fixed('boolean', 0, 1), 1, true],
    [fixed('boolean', 0, 1), 0.5, false],
    [fixed('frequency', 0, 4), 4, true],
    [fixed('frequency', 0, 4), 5, false],
    [fixed('trend', -2, 2), -2, true],
    [fixed('trend', -2, 2), 1.5, false],
    [program, 2, true],
    [program, 3, false],
    [fixed('text', null, null), 1, false],
  ])('%j takes %p: %p', (definition, value, fits) => {
    expect(valueFits(definition, value)).toBe(fits);
  });
});

describe('log metrics and roll-ups', () => {
  it('gives a log metric an optional unit and no range, and takes any number typed for a period its log does not feed', () => {
    expect(resolveDefinition(null, { name: 'Travels', type: 'log', frequency: 'year', unit: '€' })).toEqual({ type: 'log', minValue: null, maxValue: null, unit: '€', labels: [] });
    expect(() => resolveDefinition(null, { name: 'Travels', type: 'log', frequency: 'year', minValue: 0 })).toThrow('no range');
    expect(valueFits({ type: 'log', minValue: null, maxValue: null, labels: [] }, -12.75)).toBe(true);
  });

  it('rolls up a daily or weekly metric holding numbers only, and lets go when it stops being one', () => {
    expect(resolveRollup('number', 'day', 'sum', null)).toBe('sum');
    expect(resolveRollup('rating', 'week', undefined, 'average')).toBe('average');
    expect(resolveRollup('counter', 'week', null, 'average')).toBeNull();
    expect(resolveRollup('number', 'month', undefined, 'sum')).toBeNull();
    expect(resolveRollup('text', 'day', undefined, 'count')).toBeNull();
    expect(() => resolveRollup('number', 'month', 'sum', null)).toThrow('rolls up');
    expect(() => resolveRollup('choice', 'day', 'last', null)).toThrow('rolls up');
  });
});

describe('definitionOf', () => {
  it('reads the stored bounds as numbers', () => {
    expect(definitionOf({ type: 'number', minValue: '0.500000', maxValue: null, unit: 'h', labels: [] }))
      .toEqual({ type: 'number', minValue: 0.5, maxValue: null, unit: 'h', labels: [] });
    expect(numberOf(null)).toBeNull();
  });
});

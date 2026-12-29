import { describe, expect, it } from 'vitest';

import type { LifeMetric } from '../../services/api';
import { checkLifeValue, lifeCellKey, lifeNumberFormat, parseLifeValue } from './lifeValues';

const rating: LifeMetric = {
  id: 6, areaId: 1, subAreaId: null, name: 'Happiness', helpText: null, type: 'rating', frequency: 'month', direction: 'higher',
  minValue: 1, maxValue: 5, step: null, unit: null, labels: [{ value: 5, label: 'Excellent' }], scaleId: null, startsOn: null, endsOn: null, eraId: null, replacesMetricId: null, replacedByMetricId: null, position: 0, checkIn: true, counterTags: [], counterPersonIds: [], counterGroups: [], formula: null, rollup: null, logId: null, logFieldId: null, logFilterFieldId: null, logFilterValue: null, target: null, habit: false, plannedDays: [], scoreWeight: 1, archived: false, valueCount: 0,
};
const weight: LifeMetric = { ...rating, id: 7, name: 'Weight', type: 'number', minValue: 0, maxValue: null, unit: 'kg', labels: [] };
const format = lifeNumberFormat('en');

describe('lifeValues', () => {
  it('keeps no data, zero and not applicable apart', () => {
    expect(parseLifeValue('', 'n/a')).toEqual({ kind: 'empty' });
    expect(parseLifeValue(' - ', 'n/a')).toEqual({ kind: 'empty' });
    expect(parseLifeValue('?', 'n/a')).toEqual({ kind: 'empty' });
    expect(parseLifeValue('0', 'n/a')).toEqual({ kind: 'number', value: 0 });
    expect(parseLifeValue('N/A', 'n/a')).toEqual({ kind: 'notApplicable' });
    expect(parseLifeValue('na', 's.o.')).toEqual({ kind: 'notApplicable' });
    expect(parseLifeValue('S.O.', 's.o.')).toEqual({ kind: 'notApplicable' });
  });

  it('reads numbers with a point or a comma, and nothing else', () => {
    expect(parseLifeValue('72,5', 'n/a')).toEqual({ kind: 'number', value: 72.5 });
    expect(parseLifeValue('1 250.75', 'n/a')).toEqual({ kind: 'number', value: 1250.75 });
    expect(parseLifeValue('-3', 'n/a')).toEqual({ kind: 'number', value: -3 });
    expect(parseLifeValue('.5', 'n/a')).toEqual({ kind: 'number', value: 0.5 });
    expect(parseLifeValue('four', 'n/a')).toEqual({ kind: 'invalid' });
    expect(parseLifeValue('1,2,3', 'n/a')).toEqual({ kind: 'invalid' });
    expect(parseLifeValue('1e3', 'n/a')).toEqual({ kind: 'invalid' });
  });

  it('checks a value against the metric’s scale or range', () => {
    expect(checkLifeValue(rating, 4, format)).toBeNull();
    expect(checkLifeValue(rating, 4.5, format)).toEqual({ key: 'lifeValueRatingRange', params: { min: '1', max: '5' } });
    expect(checkLifeValue(rating, 6, format)).toEqual({ key: 'lifeValueRatingRange', params: { min: '1', max: '5' } });
    // A rating by halves takes its half values, and says its step when refused
    const halves = { ...rating, minValue: 1, maxValue: 10, step: 0.5 };
    expect(checkLifeValue(halves, 7.5, format)).toBeNull();
    expect(checkLifeValue(halves, 7.25, format)).toEqual({ key: 'lifeValueRatingStep', params: { min: '1', max: '10', step: '0.5' } });
    expect(checkLifeValue({ ...rating, minValue: null, maxValue: null }, 0, format)).toEqual({ key: 'lifeValueRatingRange', params: { min: '1', max: '5' } });
    expect(checkLifeValue(weight, 72.25, format)).toBeNull();
    expect(checkLifeValue(weight, -1, format)).toEqual({ key: 'lifeValueAtLeast', params: { min: '0' } });
    expect(checkLifeValue({ ...weight, minValue: null, maxValue: 200 }, 201, format)).toEqual({ key: 'lifeValueAtMost', params: { max: '200' } });
    expect(checkLifeValue({ ...weight, maxValue: 200 }, 201, format)).toEqual({ key: 'lifeValueBetween', params: { min: '0', max: '200' } });
    expect(checkLifeValue(weight, 1.1234567, format)).toEqual({ key: 'lifeValueTooPrecise', params: { count: 6 } });
    expect(checkLifeValue(weight, 1e-7, format)).toEqual({ key: 'lifeValueTooPrecise', params: { count: 6 } });
    expect(checkLifeValue(weight, 2e12, format)).toEqual({ key: 'lifeValueTooLarge' });
  });

  it('keys a metric’s value by its period, and checks a duration from zero up', () => {
    expect(lifeCellKey(6, '2026')).toBe('6:2026');
    const sleep = { ...weight, type: 'duration' as const, minValue: null, unit: 'hours' };
    expect(checkLifeValue(sleep, -1, format)).toEqual({ key: 'lifeValueAtLeast', params: { min: '0' } });
    expect(checkLifeValue(sleep, 7.5, format)).toBeNull();
  });
});

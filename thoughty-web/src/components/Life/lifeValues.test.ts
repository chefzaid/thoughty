import { describe, expect, it } from 'vitest';

import type { LifeMetric } from '../../services/api';
import {
  checkLifeValue,
  lifeCellKey,
  lifeNumberFormat,
  lifeValueText,
  monthPeriod,
  parseLifeValue,
  periodYear,
  ratingLabel,
  yearPeriod,
} from './lifeValues';

const rating: LifeMetric = {
  id: 6, areaId: 1, subAreaId: null, name: 'Happiness', helpText: null, type: 'rating', frequency: 'month', direction: 'higher',
  minValue: 1, maxValue: 5, unit: null, labels: [{ value: 5, label: 'Excellent' }], position: 0, archived: false, valueCount: 0,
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
    expect(checkLifeValue({ ...rating, minValue: null, maxValue: null }, 0, format)).toEqual({ key: 'lifeValueRatingRange', params: { min: '1', max: '5' } });
    expect(checkLifeValue(weight, 72.25, format)).toBeNull();
    expect(checkLifeValue(weight, -1, format)).toEqual({ key: 'lifeValueAtLeast', params: { min: '0' } });
    expect(checkLifeValue({ ...weight, minValue: null, maxValue: 200 }, 201, format)).toEqual({ key: 'lifeValueAtMost', params: { max: '200' } });
    expect(checkLifeValue({ ...weight, maxValue: 200 }, 201, format)).toEqual({ key: 'lifeValueBetween', params: { min: '0', max: '200' } });
    expect(checkLifeValue(weight, 1.1234567, format)).toEqual({ key: 'lifeValueTooPrecise', params: { count: 6 } });
    expect(checkLifeValue(weight, 1e-7, format)).toEqual({ key: 'lifeValueTooPrecise', params: { count: 6 } });
    expect(checkLifeValue(weight, 2e12, format)).toEqual({ key: 'lifeValueTooLarge' });
  });

  it('writes a cell as the reader reads numbers', () => {
    expect(lifeValueText(undefined, format, 'n/a')).toBe('');
    expect(lifeValueText({ value: null, notApplicable: true }, format, 'n/a')).toBe('n/a');
    expect(lifeValueText({ value: 0, notApplicable: false }, format, 'n/a')).toBe('0');
    expect(lifeValueText({ value: 1250.5, notApplicable: false }, lifeNumberFormat('fr'), 's.o.')).toBe('1250,5');
  });

  it('names periods and finds a rating’s label', () => {
    expect(monthPeriod(2026, 3)).toBe('2026-03');
    expect(yearPeriod(2026)).toBe('2026');
    expect(periodYear('2026-03')).toBe(2026);
    expect(lifeCellKey(6, '2026')).toBe('6:2026');
    expect(ratingLabel(rating, 5)).toBe('Excellent');
    expect(ratingLabel(rating, 4)).toBeNull();
    expect(ratingLabel(rating, null)).toBeNull();
    expect(ratingLabel(weight, 5)).toBeNull();
  });
});

import { describe, expect, it } from 'vitest';

import type { LifeMetric } from '../../services/api';
import { metricDraft, metricFields, scaleValues } from './lifeMetricDraft';

const happiness: LifeMetric = {
  id: 6, areaId: 1, subAreaId: 3, name: 'Happiness', helpText: '5 = great', type: 'rating', frequency: 'month', direction: 'higher',
  minValue: 1, maxValue: 5, unit: null, labels: [{ value: 5, label: 'Excellent' }], position: 0, archived: false, valueCount: 2,
};
const sleep = { id: 3, areaId: 1, name: 'Sleep', position: 0 };

describe('lifeMetricDraft', () => {
  it('starts a new metric as a monthly rating from 1 to 5', () => {
    const fields = metricFields(undefined, []);
    expect(fields).toMatchObject({ name: '', type: 'rating', frequency: 'month', direction: 'higher', scaleMin: '1', scaleMax: '5', subAreaId: '' });
    expect(metricDraft(fields)).toEqual({ problem: { field: 'name', key: 'lifeMetricNameRequired' } });
  });

  it('turns a rating’s fields into its draft, labels within the scale only', () => {
    const fields = { ...metricFields(happiness, [sleep]), labels: { 1: 'Abysmal', 5: ' Excellent ', 9: 'Off the scale', 3: '  ' } };
    expect(fields.subAreaId).toBe('3');
    expect(metricDraft(fields)).toEqual({
      draft: {
        name: 'Happiness', type: 'rating', frequency: 'month', subAreaId: 3, direction: 'higher', helpText: '5 = great',
        minValue: 1, maxValue: 5, unit: null, labels: [{ value: 1, label: 'Abysmal' }, { value: 5, label: 'Excellent' }],
      },
    });
    expect(metricDraft({ ...fields, scaleMin: '5', scaleMax: '5' })).toEqual({ problem: { field: 'scale', key: 'lifeMetricScaleInvalid' } });
    expect(metricDraft({ ...fields, scaleMin: '1.5' })).toEqual({ problem: { field: 'scale', key: 'lifeMetricScaleInvalid' } });
    expect(metricDraft({ ...fields, scaleMin: '0', scaleMax: '101' })).toEqual({ problem: { field: 'scale', key: 'lifeMetricScaleInvalid' } });
  });

  it('turns a number’s fields into its draft, with an optional range', () => {
    const weight = { ...happiness, type: 'number' as const, frequency: 'year' as const, subAreaId: 99, minValue: 0, maxValue: null, unit: 'kg', labels: [] };
    const fields = metricFields(weight, [sleep]);
    expect(fields).toMatchObject({ subAreaId: '', minValue: '0', maxValue: '', unit: 'kg' });
    expect(metricDraft({ ...fields, maxValue: '250,5' })).toEqual({
      draft: {
        name: 'Happiness', type: 'number', frequency: 'year', subAreaId: null, direction: 'higher', helpText: '5 = great',
        minValue: 0, maxValue: 250.5, unit: 'kg', labels: [],
      },
    });
    expect(metricDraft({ ...fields, minValue: '10', maxValue: '5' })).toEqual({ problem: { field: 'range', key: 'lifeMetricRangeInvalid' } });
    expect(metricDraft({ ...fields, minValue: 'low' })).toEqual({ problem: { field: 'range', key: 'lifeMetricRangeInvalid' } });
  });

  it('lists a valid scale’s values', () => {
    expect(scaleValues({ scaleMin: '0', scaleMax: '3' })).toEqual([0, 1, 2, 3]);
    expect(scaleValues({ scaleMin: '', scaleMax: '3' })).toEqual([]);
  });
});

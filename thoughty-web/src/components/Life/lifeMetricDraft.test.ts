import { describe, expect, it } from 'vitest';

import type { LifeMetric } from '../../services/api';
import { getTranslation } from '../../utils/translations';
import { t } from './life.test-helpers';
import { canBeScored, choiceOptions, metricDraft, metricFields, scaleValues } from './lifeMetricDraft';
import { lifeMetricSummary, metricCaption } from './lifeMetricSummary';

const tFr = (key: string, params?: Record<string, string | number>) => getTranslation('fr', key, params);
const tEs = (key: string, params?: Record<string, string | number>) => getTranslation('es', key, params);

const happiness: LifeMetric = {
  id: 6, areaId: 1, subAreaId: 3, name: 'Happiness', helpText: '5 = great', type: 'rating', frequency: 'month', direction: 'higher',
  minValue: 1, maxValue: 5, step: null, unit: null, labels: [{ value: 5, label: 'Excellent' }], scaleId: null, startsOn: null, endsOn: null, eraId: null, replacesMetricId: null, replacedByMetricId: null, position: 0, checkIn: true, counterTags: [], counterPersonIds: [], counterGroups: [], formula: null, rollup: null, logId: null, logFieldId: null, logFilterFieldId: null, logFilterValue: null, target: null, habit: false, plannedDays: [], scoreWeight: 1, archived: false, valueCount: 2,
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
        minValue: 1, maxValue: 5, step: null, unit: null, labels: [{ value: 1, label: 'Abysmal' }, { value: 5, label: 'Excellent' }], scaleId: null, startsOn: null, endsOn: null, eraId: null, checkIn: true,
        target: null, habit: false, plannedDays: [], scoreWeight: 1,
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
        minValue: 0, maxValue: 250.5, unit: 'kg', labels: [], scaleId: null, startsOn: null, endsOn: null, eraId: null, checkIn: true,
        target: null, habit: false, plannedDays: [], scoreWeight: 1,
      },
    });
    expect(metricDraft({ ...fields, minValue: '10', maxValue: '5' })).toEqual({ problem: { field: 'range', key: 'lifeMetricRangeInvalid' } });
    expect(canBeScored({ ...fields, maxValue: '' })).toBe(false);
    expect(canBeScored({ ...fields, maxValue: '250' })).toBe(true);
    expect(canBeScored({ ...fields, direction: 'neutral', maxValue: '250' })).toBe(false);
    expect(canBeScored({ ...fields, type: 'trend' })).toBe(true);
    expect(metricDraft({ ...fields, minValue: 'low' })).toEqual({ problem: { field: 'range', key: 'lifeMetricRangeInvalid' } });
  });

  it('gives a rating its scale preset’s range and words, and its dates, an era or the days typed', () => {
    const quality = { id: 2, name: 'Quality', minValue: 1, maxValue: 10, labels: [{ value: 10, label: 'Best' }], metricCount: 1 };
    const fields = { ...metricFields(happiness, [sleep]), scaleId: '2', dates: { mode: 'era' as const, startsOn: '', endsOn: '', eraId: '4' } };
    expect(metricDraft(fields, [], [quality])).toEqual({
      draft: expect.objectContaining({ scaleId: 2, minValue: 1, maxValue: 10, labels: quality.labels, startsOn: null, endsOn: null, eraId: 4 }),
    });
    // A preset only counts for a rating, and one gone counts as none
    expect(metricDraft({ ...fields, scaleId: '9' }, [], [quality])).toEqual({ draft: expect.objectContaining({ scaleId: null, maxValue: 5 }) });
    const dated = { ...fields, scaleId: '', dates: { mode: 'dates' as const, startsOn: '2019-03-01', endsOn: '', eraId: '4' } };
    expect(metricDraft(dated)).toEqual({ draft: expect.objectContaining({ startsOn: '2019-03-01', endsOn: null, eraId: null }) });
    expect(metricDraft({ ...dated, dates: { ...dated.dates, endsOn: '2019-02-01' } })).toEqual({ problem: { field: 'dates', key: 'lifeDatesInvalid' } });
    expect(metricDraft({ ...dated, dates: { ...dated.dates, mode: 'era', eraId: '' } })).toEqual({ problem: { field: 'dates', key: 'lifeDatesEraRequired' } });
    expect(metricFields({ ...happiness, scaleId: 2, eraId: 4 }, []).dates.mode).toBe('era');
  });

  it('lists a valid scale’s values', () => {
    expect(scaleValues({ scaleMin: '0', scaleMax: '3' })).toEqual([0, 1, 2, 3]);
    expect(scaleValues({ scaleMin: '', scaleMax: '3' })).toEqual([]);
  });
});

describe('lifeMetricSummary', () => {
  const shape = (overrides: Partial<LifeMetric>) => ({ ...happiness, minValue: null, maxValue: null, unit: null, labels: [], ...overrides });

  it('sums each type up in a line, without a better way for a choice or a text', () => {
    expect(lifeMetricSummary(shape({ type: 'duration', frequency: 'day', unit: 'hours', maxValue: 24 }), 'en', t)).toBe('Duration in hours · –24 · Daily · Higher is better');
    expect(lifeMetricSummary(shape({ type: 'boolean', frequency: 'week', direction: 'neutral' }), 'en', t)).toBe('Yes or no · Weekly · Neither is better');
    expect(lifeMetricSummary(shape({ type: 'choice', frequency: 'quarter', labels: [{ value: 1, label: 'Solo' }, { value: 2, label: 'Friends' }] }), 'fr', tFr))
      .toBe('Choix : Solo, Friends · Trimestriel');
    expect(lifeMetricSummary(shape({ type: 'trend', frequency: 'year' }), 'en', t)).toBe('Trend · Yearly · Higher is better');
    expect(lifeMetricSummary(shape({ type: 'text', frequency: 'year' }), 'es', tEs)).toBe('Texto · Anual');
    expect(metricCaption({ name: 'Sleep', type: 'duration', unit: 'minutes' }, t)).toBe('Sleep (minutes)');
    expect(metricCaption({ name: 'Rest', type: 'duration', unit: 'fortnights' }, t)).toBe('Rest (fortnights)');
    expect(metricCaption({ name: 'Mood', type: 'rating', unit: null }, t)).toBe('Mood');
  });
});

describe('choiceOptions', () => {
  it('skips empty options and gives new ones keys after any the metric has had', () => {
    expect(choiceOptions([{ key: null, label: ' A ' }, { key: null, label: '' }, { key: 2, label: 'B' }], [7])).toEqual([{ value: 8, label: 'A' }, { value: 2, label: 'B' }]);
    expect(choiceOptions(Array.from({ length: 21 }, (_, index) => ({ key: null, label: `O${index}` })), [])).toBeNull();
  });

  it('makes the journal’s mood a 1 to 5 scale with the moods’ words, never asked in the check-in', () => {
    const fields = { ...metricFields(undefined, []), name: 'Mood', type: 'mood' as const, checkIn: true };
    const words = [1, 2, 3, 4, 5].map((value) => ({ value, label: getTranslation('en', `moodLevel${value}`) }));
    expect(metricDraft(fields, [], [], undefined, words)).toEqual({ draft: expect.objectContaining({ type: 'mood', minValue: 1, maxValue: 5, unit: null, labels: words, checkIn: false }) });
  });

  it('gives a rating a step, its words on whole values only, and refuses a step not reaching the highest value', () => {
    const fields = { ...metricFields(undefined, []), name: 'Sleep quality', type: 'rating' as const, scaleMin: '1', scaleMax: '10', scaleStep: '0.5', labels: { 10: 'Best', 1: 'Worst', '1.5': 'Off' } };
    expect(scaleValues(fields)).toHaveLength(19);
    expect(metricDraft(fields)).toEqual({ draft: expect.objectContaining({ minValue: 1, maxValue: 10, step: 0.5, labels: [{ value: 1, label: 'Worst' }, { value: 10, label: 'Best' }] }) });
    expect(metricDraft({ ...fields, scaleStep: '1' })).toEqual({ draft: expect.objectContaining({ step: null }) });
    expect(metricDraft({ ...fields, scaleStep: '0.4' })).toEqual({ problem: { field: 'scale', key: 'lifeMetricScaleInvalid' } });
    expect(metricFields({ ...happiness, minValue: 1, maxValue: 10, step: 0.5 }, []).scaleStep).toBe('0.5');
  });
});

import { describe, expect, it } from 'vitest';

import type { LifeCheckIn } from '../../services/api';
import { area, metric } from './life.test-helpers';
import { checkInKey, checkInPlan, EARLIER_PERIODS_SHOWN, lastPeriodValues, parseAreaTags } from './lifeCheckIn';
import { shiftPeriod } from './lifeSequence';
import { setWritersCalendar } from '../../utils/writersCalendar';

const happiness = metric({ id: 6, name: 'Happiness', frequency: 'month' });
const sleep = metric({ id: 7, name: 'Sleep', type: 'duration', unit: 'hours', frequency: 'day', minValue: null, maxValue: null, labels: [] });
const weight = metric({ id: 8, name: 'Weight', type: 'number', frequency: 'week', labels: [], startsOn: '2026-01-01' });
const smoking = metric({ id: 9, name: 'Smoking', type: 'boolean', frequency: 'year', endsOn: '2021-12-31', labels: [] });
const data = (changes: Partial<LifeCheckIn> = {}): LifeCheckIn => ({
  areas: [area({ id: 1 })],
  metrics: [happiness, sleep, weight, smoking],
  values: [],
  reflections: [],
  links: [],
  ...changes,
});

describe('checkInPlan', () => {
  it('asks for each metric’s current period while it is tracked, today first', () => {
    const plan = checkInPlan(data(), '2026-12-05');
    expect(plan.current.map((group) => [group.frequency, group.period, group.fields.map((field) => field.metric.name)])).toEqual([
      ['day', '2026-12-05', ['Sleep']],
      ['week', '2026-11-30', ['Weight']],
      ['month', '2026-12', ['Happiness']],
    ]);
  });

  it('asks for the week of the writer’s week start: from Sunday, or Saturday', () => {
    setWritersCalendar({ timeZone: 'America/New_York', weekStart: 'sunday' });
    const sunday = checkInPlan(data(), '2026-12-05');
    expect(sunday.current.find((group) => group.frequency === 'week')?.period).toBe('2026-11-29');
    expect(sunday.missing.map(checkInKey)).toEqual(['8:2026-11-22']);
    setWritersCalendar({ timeZone: 'Asia/Riyadh', weekStart: 'saturday' });
    expect(checkInPlan(data(), '2026-12-05').current.find((group) => group.frequency === 'week')?.period).toBe('2026-12-05');
  });

  it('asks again for the period before when it was left empty after the metric started, or its first value', () => {
    // Weight starts on 1 January 2026: last week is missing; Happiness and Sleep have no value before, so nothing is
    expect(checkInPlan(data(), '2026-12-05').missing.map(checkInKey)).toEqual(['8:2026-11-23']);
    const recorded = data({ values: [{ metricId: 6, period: '2026-10', value: 4, text: null, notApplicable: false, counted: false }] });
    expect(checkInPlan(recorded, '2026-12-05').missing.map(checkInKey)).toEqual(['6:2026-11', '8:2026-11-23']);
    // A value before the ones read counts as a first value
    expect(checkInPlan(data({ metrics: [{ ...sleep, valueCount: 3 }] }), '2026-12-05').missing.map(checkInKey)).toEqual(['7:2026-12-04']);
    // Filled, it is no longer missing, unless kept from when the check-in opened
    const filled = data({ values: [{ metricId: 8, period: '2026-11-23', value: 70, text: null, notApplicable: false, counted: false }] });
    expect(checkInPlan(filled, '2026-12-05').missing).toEqual([]);
    expect(checkInPlan(filled, '2026-12-05', new Set(['8:2026-11-23'])).missing.map(checkInKey)).toEqual(['8:2026-11-23']);
  });

  it('leaves out a metric whose area the API did not send, and periods outside the area’s dates', () => {
    expect(checkInPlan(data({ areas: [] }), '2026-12-05')).toEqual({ current: [], missing: [], earlier: [] });
    const ended = checkInPlan(data({ areas: [area({ id: 1, endsOn: '2026-11-30' })] }), '2026-12-05');
    expect(ended.current.map((group) => group.frequency)).toEqual(['week']);
  });
});

describe('back-filling and copying in the check-in', () => {
  it('offers the earlier periods still missing since January last year, the latest first, a dozen per metric at most', () => {
    // Weight starts on 1 January 2026: every week before last one is missing, from the latest; the cap holds
    const plan = checkInPlan(data(), '2026-12-05');
    expect(plan.earlier.map(checkInKey)).toEqual(Array.from({ length: EARLIER_PERIODS_SHOWN }, (_, index) => `8:${shiftPeriod('week', '2026-11-16', -index)}`));
    // Happiness, with a value in August, is missing every month since it but the last one (asked apart)
    const recorded = checkInPlan(data({ metrics: [happiness], values: [{ metricId: 6, period: '2026-08', value: 4, text: null, notApplicable: false, counted: false }] }), '2026-12-05');
    expect(recorded.earlier.map(checkInKey)).toEqual(['6:2026-10', '6:2026-09']);
    // Filled since the check-in opened, a field stays in place
    const filled = data({ metrics: [happiness], values: [
      { metricId: 6, period: '2026-08', value: 4, text: null, notApplicable: false, counted: false },
      { metricId: 6, period: '2026-10', value: 3, text: null, notApplicable: false, counted: false },
    ] });
    expect(checkInPlan(filled, '2026-12-05').earlier.map(checkInKey)).toEqual(['6:2026-09']);
    expect(checkInPlan(filled, '2026-12-05', new Set(['6:2026-10'])).earlier.map(checkInKey)).toEqual(['6:2026-10', '6:2026-09']);
  });

  it('copies the previous period’s value into each empty field only', () => {
    const values = new Map([
      ['6:2026-11', { metricId: 6, period: '2026-11', value: 4, text: null, notApplicable: false, counted: false }],
      ['8:2026-11-23', { metricId: 8, period: '2026-11-23', value: null, text: null, notApplicable: true, counted: false }],
      ['8:2026-11-30', { metricId: 8, period: '2026-11-30', value: 71, text: null, notApplicable: false, counted: false }],
    ]);
    const fields = [
      { area: area({ id: 1 }), metric: happiness, period: '2026-12' },
      { area: area({ id: 1 }), metric: weight, period: '2026-11-30' },
      { area: area({ id: 1 }), metric: sleep, period: '2026-12-05' },
    ];
    expect(lastPeriodValues(fields, values).map(({ field, value }) => [field.metric.id, value.value])).toEqual([[6, 4]]);
    expect(lastPeriodValues([{ area: area({ id: 1 }), metric: weight, period: '2026-12-07' }], values).map(({ value }) => value.value)).toEqual([71]);
  });
});

describe('parseAreaTags', () => {
  it('reads tags separated by commas, trimmed, without a leading #, each once', () => {
    expect(parseAreaTags(' sport, #sleep ,, sport ,# ')).toEqual(['sport', 'sleep']);
    expect(parseAreaTags('')).toEqual([]);
  });
});

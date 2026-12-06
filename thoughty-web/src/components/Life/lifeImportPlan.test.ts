import { describe, expect, it } from 'vitest';

import type { LifeValue } from '../../services/api';
import { lifeWords, parseLifeCell } from './lifeCells';
import { importPlan, type ImportTarget } from './lifeImportPlan';
import type { ImportReading } from './lifeImportRead';
import { lifeNumberFormat } from './lifeValues';
import { metric, t } from './life.test-helpers';

const mood = metric({ id: 1, name: 'Mood' });
const sleep = metric({ id: 2, name: 'Sleep', type: 'duration', frequency: 'day', minValue: null, maxValue: null, unit: 'hours' });
const month = (year: number, value: number) => ({ precision: 'month', year, month: value }) as const;
const read = (target: typeof mood, text: string) => parseLifeCell(target, text, lifeWords(t), lifeNumberFormat('en'));
const held = (metricId: number, period: string, value: number, counted = false): [string, LifeValue] =>
  [`${metricId}:${period}`, { metricId, period, value, text: null, notApplicable: false, counted }];

const reading: ImportReading = {
  sources: [{ key: 'a', label: 'Mood', where: 'A1' }, { key: 'b', label: 'Sleep', where: 'B' }, { key: 'c', label: 'Other', where: 'C' }],
  cells: [
    { ref: 'B2', source: 'a', when: month(2025, 1), text: '3' },
    { ref: 'C2', source: 'a', when: month(2025, 2), text: '4' },
    { ref: 'D2', source: 'a', when: month(2025, 3), text: '9' },
    { ref: 'E2', source: 'a', when: month(2025, 4), text: 'n/a' },
    { ref: 'F2', source: 'a', when: month(2025, 5), text: '2' },
    { ref: 'G2', source: 'a', when: month(2025, 5), text: '5' },
    { ref: 'H2', source: 'a', when: month(2019, 1), text: '5' },
    { ref: 'I2', source: 'a', when: month(2025, 6), text: '4' },
    { ref: 'J2', source: 'a', when: month(2025, 7), text: '-' },
    { ref: 'K2', source: 'a', when: null, text: '1' },
    { ref: 'B3', source: 'b', when: month(2025, 1), text: '7:30' },
    { ref: 'B4', source: 'b', when: { precision: 'day', year: 2025, month: 1, day: 2 }, text: '7:30' },
    { ref: 'C3', source: 'c', when: month(2025, 1), text: '1' },
    { ref: 'C4', source: 'c', when: month(2025, 2), text: '1' },
  ],
};

describe('importPlan', () => {
  const targets = new Map<string, ImportTarget>([
    ['a', { metric: mood, range: { start: '2020-01-01', end: null } }],
    ['b', { metric: sleep, range: { start: null, end: null } }],
  ]);
  const existing = new Map([held(1, '2025-01', 2), held(1, '2025-02', 4), held(1, '2025-06', 1, true)]);
  const plan = (replace: boolean) => importPlan({ reading, targets, existing, read, replace, weekStart: 'monday', language: 'en', t });

  it('counts what is new, kept, already there, worked out and left out, and says why each refusal is one', () => {
    const kept = plan(false);
    expect(kept.writes).toEqual([
      { metricId: 1, period: '2025-04', value: { value: null, text: null, notApplicable: true } },
      { metricId: 1, period: '2025-05', value: { value: 5, text: null, notApplicable: false } },
      { metricId: 2, period: '2025-01-02', value: { value: 7.5, text: null, notApplicable: false } },
    ]);
    expect([kept.added, kept.replaced, kept.kept, kept.same, kept.worked, kept.unmatched]).toEqual([3, 0, 1, 1, 1, 2]);
    expect(kept.refused.map((refusal) => refusal.text)).toEqual([
      'D2 · Mood, March 2025: Type a whole number from 1 to 5.',
      'F2 · Mood, May 2025: given again further on: the last one is imported.',
      'H2 · Mood, January 2019: outside the dates the metric is tracked within.',
      'K2 · Mood: its date cannot be read.',
      'B3 · Sleep: its date does not say which period it is for (a month for a daily metric, say).',
    ]);
  });

  it('replaces values recorded when asked to', () => {
    const replaced = plan(true);
    expect([replaced.added, replaced.replaced, replaced.kept]).toEqual([3, 1, 0]);
    expect(replaced.writes[0]).toEqual({ metricId: 1, period: '2025-01', value: { value: 3, text: null, notApplicable: false } });
  });
});

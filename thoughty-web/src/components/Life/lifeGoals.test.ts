import { describe, expect, it } from 'vitest';

import type { LifeGoal, LifeLogItem, LifeValue } from '../../services/api';
import { metric } from './life.test-helpers';
import { goalProgress, goalSpan, meetsTarget, nextSpanStart } from './lifeGoals';

const goal = (changes: Partial<LifeGoal> = {}): LifeGoal => ({
  id: 1, name: null, metricId: 6, logId: null, logFieldId: null, measure: 'average', comparison: 'at_least', target: 4, span: 'year',
  startsOn: null, endsOn: null, ...changes,
});
const value = (metricId: number, period: string, number: number | null, notApplicable = false): LifeValue =>
  ({ metricId, period, value: number, text: null, notApplicable, counted: false });
const item = (changes: Partial<LifeLogItem>): LifeLogItem => ({
  id: 1, logId: 4, title: 'Book', status: 'done', occurredOn: '2026-03-01', endedOn: null, values: [], noteCount: 0, ...changes,
} as LifeLogItem);

const happiness = metric({ id: 6, target: 4 });
const months = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11'];

describe('goal spans', () => {
  it('covers the writer’s current week, month, quarter or year, or the goal’s own days', () => {
    expect(goalSpan(goal(), '2026-12-06')).toEqual({ first: '2026-01-01', last: '2026-12-31' });
    expect(goalSpan(goal({ span: 'quarter' }), '2026-05-06')).toEqual({ first: '2026-04-01', last: '2026-06-30' });
    expect(goalSpan(goal({ span: 'month' }), '2026-02-10')).toEqual({ first: '2026-02-01', last: '2026-02-28' });
    expect(goalSpan(goal({ span: 'week' }), '2026-12-06')).toEqual({ first: '2026-11-30', last: '2026-12-06' });
    expect(goalSpan(goal({ span: 'dates', startsOn: '2026-03-01', endsOn: '2026-04-15' }), '2026-12-06')).toEqual({ first: '2026-03-01', last: '2026-04-15' });
    expect(nextSpanStart(goal(), '2026-12-06')).toBe('2027-01-01');
    expect(nextSpanStart(goal({ span: 'dates' }), '2026-12-06')).toBeNull();
  });

  it('meets a target the way the metric’s direction says, and yes for a yes or no', () => {
    expect(meetsTarget(happiness, 4)).toBe(true);
    expect(meetsTarget(happiness, 3)).toBe(false);
    expect(meetsTarget(metric({ direction: 'lower', target: 2 }), 1)).toBe(true);
    expect(meetsTarget(metric({ type: 'boolean' }), 1)).toBe(true);
    expect(meetsTarget(metric({ target: null }), 5)).toBe(false);
  });
});

describe('goalProgress', () => {
  it('averages the metric’s values of the span, leaving out not applicable, and says whether it holds', () => {
    const values = [value(6, '2025-12', 1), ...months.map((month) => value(6, `2026-${month}`, 4)), value(6, '2026-12', null, true), value(7, '2026-01', 1)];
    expect(goalProgress(goal(), { metric: happiness, values }, '2026-12-06')).toMatchObject({ current: 4, state: 'onTrack' });
    expect(goalProgress(goal({ target: 4.5 }), { metric: happiness, values }, '2026-12-06')).toMatchObject({ state: 'behind' });
    expect(goalProgress(goal({ comparison: 'at_most', target: 3 }), { metric: happiness, values }, '2026-12-06').state).toBe('behind');
    expect(goalProgress(goal(), { metric: happiness, values: [] }, '2026-12-06')).toMatchObject({ current: null, state: 'noData' });
    const ended = goal({ span: 'dates', startsOn: '2026-01-01', endsOn: '2026-06-30' });
    expect(goalProgress(ended, { metric: happiness, values }, '2026-12-06').state).toBe('reached');
    expect(goalProgress({ ...ended, target: 5 }, { metric: happiness, values }, '2026-12-06').state).toBe('ended');
  });

  it('adds up a total against the pace of the periods gone by, a period still open not asked for yet', () => {
    const lifting = metric({ id: 9, type: 'number', minValue: 0, maxValue: 31, labels: [] });
    const values = months.map((month) => value(9, `2026-${month}`, 12));
    const behind = goalProgress(goal({ metricId: 9, measure: 'total', target: 150 }), { metric: lifting, values }, '2026-12-06');
    // 11 of 12 months are over: 137.5 by now keeps 150 on track, and 132 is within a tenth of it
    expect(behind).toMatchObject({ current: 132, expected: 137.5, state: 'onTrack' });
    expect(goalProgress(goal({ metricId: 9, measure: 'total', target: 180 }), { metric: lifting, values }, '2026-12-06').state).toBe('behind');
    expect(goalProgress(goal({ metricId: 9, measure: 'total', target: 120 }), { metric: lifting, values }, '2026-12-06').state).toBe('reached');
    expect(goalProgress(goal({ metricId: 9, measure: 'total', target: 100, comparison: 'at_most' }), { metric: lifting, values }, '2026-12-06').state).toBe('over');
    expect(goalProgress(goal({ metricId: 9, measure: 'total', target: 200, comparison: 'at_most' }), { metric: lifting, values }, '2026-12-06').state).toBe('onTrack');
    const spring = months.slice(0, 5).map((month) => value(9, `2026-${month}`, 20));
    // A limit of 150 spent at 100 by June, when 62.5 would keep the pace
    expect(goalProgress(goal({ metricId: 9, measure: 'total', target: 150, comparison: 'at_most' }), { metric: lifting, values: spring }, '2026-06-15'))
      .toMatchObject({ current: 100, expected: 62.5, state: 'behind' });
    expect(goalProgress(goal({ metricId: 9, measure: 'total', target: 140, comparison: 'at_most', span: 'dates', startsOn: '2026-01-01', endsOn: '2026-11-30' }), { metric: lifting, values }, '2026-12-06').state).toBe('reached');
    expect(goalProgress(goal({ metricId: 9, measure: 'total', target: 140, span: 'dates', startsOn: '2026-01-01', endsOn: '2026-11-30' }), { metric: lifting, values }, '2026-12-06').state).toBe('ended');
    // Nothing is asked before the span starts
    expect(goalProgress(goal({ metricId: 9, measure: 'total', target: 10, span: 'dates', startsOn: '2027-01-01', endsOn: '2027-12-31' }), { metric: lifting, values }, '2026-12-06'))
      .toMatchObject({ current: 0, expected: 0, state: 'onTrack' });
  });

  it('counts the periods meeting the target, or with yes, a week by its fourth day', () => {
    const values = [value(6, '2026-01', 5), value(6, '2026-02', 3), value(6, '2026-03', 4)];
    expect(goalProgress(goal({ measure: 'count', target: 2 }), { metric: happiness, values }, '2026-12-06')).toMatchObject({ current: 2, state: 'reached' });
    const walked = metric({ id: 3, type: 'boolean', frequency: 'week', minValue: 0, maxValue: 1, labels: [] });
    const weeks = [value(3, '2025-12-29', 1), value(3, '2026-11-30', 1), value(3, '2026-11-23', 0)];
    expect(goalProgress(goal({ metricId: 3, measure: 'count', target: 30 }), { metric: walked, values: weeks }, '2026-12-06').current).toBe(2);
    expect(goalProgress(goal({ metricId: 3, measure: 'count', target: 1, span: 'month' }), { metric: walked, values: weeks }, '2026-12-06').current).toBe(1);
  });

  it('counts a log’s items done by their last day or their day, and averages or adds up a field', () => {
    const items = [
      item({ id: 1, occurredOn: '2025-12-20', endedOn: '2026-01-03', values: [{ fieldId: 5, value: 4, text: null, date: null }] }),
      item({ id: 2, occurredOn: '2026-05-01', values: [{ fieldId: 5, value: 2, text: null, date: null }] }),
      item({ id: 3, occurredOn: '2026-06-01', status: 'in_progress' }),
      item({ id: 4, occurredOn: null }),
      item({ id: 5, occurredOn: '2026-07-01' }),
    ];
    const books = goal({ metricId: null, logId: 4, measure: 'count', target: 20 });
    expect(goalProgress(books, { items }, '2026-12-06')).toMatchObject({ current: 3, state: 'behind' });
    expect(goalProgress({ ...books, measure: 'average', logFieldId: 5, target: 3 }, { items }, '2026-12-06')).toMatchObject({ current: 3, state: 'onTrack' });
    expect(goalProgress({ ...books, measure: 'total', logFieldId: 5, target: 6 }, { items }, '2026-12-06')).toMatchObject({ current: 6, state: 'reached' });
    expect(goalProgress({ ...books, measure: 'average', logFieldId: 8 }, { items }, '2026-12-06').state).toBe('noData');
    expect(goalProgress(goal({ metricId: 6 }), {}, '2026-12-06').state).toBe('noData');
  });
});

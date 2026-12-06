import { describe, expect, it } from 'vitest';

import type { LifeLog } from '../../services/api';
import { metric } from './life.test-helpers';
import { chosenTopic, countsPeriods, goalDraft, goalFields, goalMetrics, measuredFields, spansFor } from './lifeGoalDraft';

const happiness = metric({ id: 6, target: 4 });
const yearly = metric({ id: 7, name: 'Weight', type: 'number', frequency: 'year', labels: [] });
const books = { id: 4, areaId: 1, name: 'Books', fields: [{ id: 5, name: 'Pages', type: 'number' }, { id: 8, name: 'Author', type: 'text' }] } as unknown as LifeLog;

describe('the goal form', () => {
  it('offers the tracked metrics holding numbers, and the spans that hold their periods', () => {
    expect(goalMetrics([happiness, metric({ id: 2, type: 'text' }), metric({ id: 3, archived: true })]).map((item) => item.id)).toEqual([6]);
    expect(spansFor(happiness)).toEqual(['month', 'quarter', 'year', 'dates']);
    expect(spansFor(yearly)).toEqual(['year', 'dates']);
    expect(spansFor(undefined)).toEqual(['week', 'month', 'quarter', 'year', 'dates']);
    expect(measuredFields(books).map((field) => field.id)).toEqual([5]);
    expect(countsPeriods(happiness)).toBe(true);
    expect(countsPeriods(yearly)).toBe(false);
    expect(chosenTopic('', [happiness], [books])).toEqual({});
  });

  it('starts a new goal at least, each year, and keeps a goal’s own settings', () => {
    expect(goalFields()).toMatchObject({ subject: '', measure: 'average', comparison: 'at_least', span: 'year', target: '' });
    expect(goalFields({ id: 1, name: 'Read', metricId: null, logId: 4, logFieldId: 5, measure: 'total', comparison: 'at_most', target: 100, span: 'dates', startsOn: '2026-01-01', endsOn: '2026-02-01' }))
      .toEqual({ subject: 'log:4', measure: 'total', logFieldId: '5', comparison: 'at_most', target: '100', span: 'dates', startsOn: '2026-01-01', endsOn: '2026-02-01', name: 'Read' });
  });

  it('says the first thing to fix, or gives the goal as the API takes it', () => {
    const fields = { ...goalFields(), subject: 'metric:6', target: '4' };
    expect(goalDraft({ ...fields, subject: '' }, [happiness], [books])).toEqual({ problem: { field: 'subject', key: 'lifeGoalSubjectRequired' } });
    expect(goalDraft({ ...fields, subject: 'metric:7', measure: 'count' }, [yearly], [books])).toEqual({ problem: { field: 'measure', key: 'lifeGoalNeedsTarget' } });
    expect(goalDraft({ ...fields, subject: 'log:4', measure: 'average', logFieldId: '8' }, [], [books])).toEqual({ problem: { field: 'measure', key: 'lifeGoalFieldRequired' } });
    expect(goalDraft({ ...fields, target: 'lots' }, [happiness], [])).toEqual({ problem: { field: 'target', key: 'lifeGoalTargetRequired' } });
    expect(goalDraft({ ...fields, span: 'dates', startsOn: '2026-05-01', endsOn: '2026-01-01' }, [happiness], [])).toEqual({ problem: { field: 'dates', key: 'lifeGoalDatesRequired' } });
    expect(goalDraft({ ...fields, span: 'week', name: '  Brighter ' }, [happiness], [])).toEqual({
      draft: { name: 'Brighter', metricId: 6, logId: null, logFieldId: null, measure: 'average', comparison: 'at_least', target: 4, span: 'year', startsOn: null, endsOn: null },
    });
    expect(goalDraft({ ...fields, subject: 'log:4', measure: 'count', logFieldId: '5', target: '20' }, [], [books])).toMatchObject({ draft: { logId: 4, logFieldId: null } });
  });
});

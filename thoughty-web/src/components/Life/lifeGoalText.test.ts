import { describe, expect, it } from 'vitest';

import type { LifeGoal, LifeLog } from '../../services/api';
import { getTranslation } from '../../utils/translations';
import { metric, t } from './life.test-helpers';
import { goalNote, goalSentence, goalTopic, measureLabel, progressText, spanText, stateLabel, topicName } from './lifeGoalText';

const tFr = (key: string, params?: Record<string, string | number>) => getTranslation('fr', key, params);
const tEs = (key: string, params?: Record<string, string | number>) => getTranslation('es', key, params);
const goal = (changes: Partial<LifeGoal> = {}): LifeGoal => ({
  id: 1, name: null, metricId: 6, logId: null, logFieldId: null, measure: 'average', comparison: 'at_least', target: 4, span: 'year', startsOn: null, endsOn: null, ...changes,
});
const happiness = metric({ id: 6, target: 4 });
const books = { id: 4, areaId: 2, name: 'Books', fields: [{ id: 5, name: 'Pages', type: 'number' }] } as unknown as LifeLog;
const span = { first: '2026-01-01', last: '2026-12-31' };

describe('goals in words', () => {
  it('names what a goal measures after its area', () => {
    const topic = goalTopic(goal(), [happiness], [books], (id) => (id === 1 ? 'Life' : 'Activities'));
    expect(topic && topicName(topic)).toBe('Life › Happiness');
    expect(goalTopic(goal({ metricId: null, logId: 4 }), [], [books], () => 'Activities')?.log?.name).toBe('Books');
    expect(goalTopic(goal({ metricId: 99 }), [happiness], [], () => '')).toBeNull();
  });

  it('says what it measures and aims for in English, French and Spanish', () => {
    expect(goalSentence(goal(), { metric: happiness }, 'en', t)).toBe('Average: at least 4, this year');
    expect(goalSentence(goal({ comparison: 'at_most', measure: 'total', span: 'month', target: 1500.5 }), { metric: happiness }, 'fr', tFr)).toBe('Total : au plus 1500,5, ce mois-ci');
    expect(goalSentence(goal({ metricId: null, logId: 4, measure: 'count', target: 20 }), { log: books }, 'es', tEs)).toBe('Elementos hechos: al menos 20, este año');
    expect(measureLabel(goal({ measure: 'total', logFieldId: 5 }), { log: books }, t)).toBe('Total of Pages');
    expect(measureLabel(goal({ measure: 'count' }), { metric: metric({ type: 'boolean' }) }, t)).toBe('Periods with yes');
    expect(measureLabel(goal({ measure: 'count' }), { metric: happiness }, t)).toBe('Periods meeting its target');
    expect(spanText(goal({ span: 'dates', startsOn: '2026-01-01', endsOn: '2026-06-30' }), 'en', t)).toBe('from January 1, 2026 to June 30, 2026');
  });

  it('says where it stands, and a gentle word when it is not where it aims', () => {
    expect(stateLabel(goal({ comparison: 'at_most' }), { state: 'reached' }, t)).toBe('Kept within it');
    expect(stateLabel(goal(), { state: 'onTrack' }, t)).toBe('On track');
    const behind = { span, current: 8, expected: 12.4, state: 'behind' as const };
    expect(goalNote(goal({ measure: 'total', target: 20 }), behind, '2026-07-01', 'en', t)).toBe('About 12 by now would keep it on track: there is time to catch up.');
    expect(goalNote(goal(), { ...behind, expected: null }, '2026-07-01', 'en', t)).toBe('Below the target so far, with time to come back to it.');
    expect(goalNote(goal({ comparison: 'at_most' }), { ...behind, expected: null }, '2026-07-01', 'en', t)).toBe('Above the limit so far, with time to come back under it.');
    expect(goalNote(goal({ comparison: 'at_most', measure: 'total' }), behind, '2026-07-01', 'en', t)).toBe('A little above the pace for this limit so far.');
    expect(goalNote(goal({ comparison: 'at_most', measure: 'total' }), { ...behind, state: 'over' }, '2026-07-01', 'en', t)).toBe('A fresh start comes on January 1, 2027.');
    expect(goalNote(goal({ span: 'dates' }), { ...behind, state: 'over' }, '2026-07-01', 'en', t)).toBeNull();
    expect(goalNote(goal(), { ...behind, state: 'ended', current: 3.456 }, '2027-01-01', 'en', t)).toBe('Ended on December 31, 2026 at 3.46.');
    expect(goalNote(goal(), { ...behind, state: 'onTrack' }, '2026-07-01', 'en', t)).toBeNull();
  });

  it('shows the progress as a count of the target, or the average so far', () => {
    expect(progressText(goal({ measure: 'count', target: 20 }), { span, current: 3, expected: 1, state: 'onTrack' }, 'en', t)).toBe('3 of 20');
    expect(progressText(goal(), { span, current: 3.8, expected: null, state: 'behind' }, 'en', t)).toBe('Average so far: 3.8');
    expect(progressText(goal(), { span, current: null, expected: null, state: 'noData' }, 'en', t)).toBe('');
  });
});

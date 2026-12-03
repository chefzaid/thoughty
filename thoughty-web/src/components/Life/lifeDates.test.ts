import { describe, expect, it } from 'vitest';

import { datesDraft, datesFields, datesText, periodBefore, periodBounds, periodInRange, rangeOf, rangeYears } from './lifeDates';
import { t } from './life.test-helpers';
import { getTranslation } from '../../utils/translations';

describe('lifeDates', () => {
  it('keeps the later start and the earlier end of an area and its metric', () => {
    expect(rangeOf({ startsOn: '2019-01-01', endsOn: null }, { startsOn: '2020-03-01', endsOn: '2021-08-31' })).toEqual({ start: '2020-03-01', end: '2021-08-31' });
    expect(rangeOf({ startsOn: '2021-01-01', endsOn: '2021-06-30' }, { startsOn: null, endsOn: null })).toEqual({ start: '2021-01-01', end: '2021-06-30' });
    expect(rangeOf(null, { startsOn: null, endsOn: null })).toEqual({ start: null, end: null });
  });

  it('gives each period its first and last days', () => {
    expect(periodBounds('day', '2026-03-05')).toEqual({ first: '2026-03-05', last: '2026-03-05' });
    expect(periodBounds('week', '2026-03-02')).toEqual({ first: '2026-03-02', last: '2026-03-08' });
    expect(periodBounds('month', '2024-02')).toEqual({ first: '2024-02-01', last: '2024-02-29' });
    expect(periodBounds('quarter', '2026-Q4')).toEqual({ first: '2026-10-01', last: '2026-12-31' });
    expect(periodBounds('year', '2026')).toEqual({ first: '2026-01-01', last: '2026-12-31' });
  });

  it('counts a period as tracked when any of its days is, and tells one that ends before a day', () => {
    const range = { start: '2026-03-15', end: '2026-06-30' };
    expect(periodInRange('month', '2026-03', range)).toBe(true);
    expect(periodInRange('month', '2026-02', range)).toBe(false);
    expect(periodInRange('month', '2026-07', range)).toBe(false);
    expect(periodInRange('year', '2026', { start: null, end: null })).toBe(true);
    expect(periodBefore('month', '2026-02', '2026-03-01')).toBe(true);
    expect(periodBefore('month', '2026-03', '2026-03-01')).toBe(false);
  });

  it('shows the years a range touches, its last ones when it ended before them, and earlier ones for a predecessor', () => {
    const years = [2024, 2025, 2026];
    expect(rangeYears(years, { start: '2025-06-01', end: null })).toEqual([2025, 2026]);
    expect(rangeYears(years, { start: '2015-01-01', end: '2021-08-31' })).toEqual([2019, 2020, 2021]);
    expect(rangeYears(years, { start: '2021-01-01', end: '2021-08-31' })).toEqual([2021]);
    expect(rangeYears(years, { start: '2026-03-02', end: null }, 2024)).toEqual([2024, 2025, 2026]);
    expect(rangeYears([], { start: null, end: '2020-01-01' })).toEqual([]);
  });

  it('says when something is tracked, in the reader’s language, with its life era', () => {
    expect(datesText({ startsOn: null, endsOn: null }, 'en', t)).toBeNull();
    expect(datesText({ startsOn: '2019-03-01', endsOn: null }, 'en', t)).toBe('Tracked from March 1, 2019');
    expect(datesText({ startsOn: null, endsOn: '2021-12-31' }, 'en', t)).toBe('Tracked until December 31, 2021');
    const fr = (key: string, params?: Record<string, string | number>) => getTranslation('fr', key, params);
    expect(datesText({ startsOn: '2019-03-01', endsOn: '2021-08-31' }, 'fr', fr, 'Société X')).toBe('Suivi du 1 mars 2019 au 31 août 2021, pendant Société X');
  });

  it('reads the dates fields as all the time, between dates or a life era', () => {
    expect(datesFields()).toEqual({ mode: 'always', startsOn: '', endsOn: '', eraId: '' });
    expect(datesFields({ startsOn: '2019-03-01', endsOn: null, eraId: null }).mode).toBe('dates');
    expect(datesFields({ startsOn: '2019-03-01', endsOn: null, eraId: 4 })).toMatchObject({ mode: 'era', eraId: '4' });
    expect(datesDraft({ mode: 'always', startsOn: '2019-03-01', endsOn: '', eraId: '4' })).toEqual({ dates: { startsOn: null, endsOn: null, eraId: null } });
    expect(datesDraft({ mode: 'dates', startsOn: '', endsOn: '2021-12-31', eraId: '' })).toEqual({ dates: { startsOn: null, endsOn: '2021-12-31', eraId: null } });
  });
});

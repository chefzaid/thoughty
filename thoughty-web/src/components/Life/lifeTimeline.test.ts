import { describe, expect, it } from 'vitest';

import type { LifeEvent } from '../../services/api';
import {
  boxOf, eventYears, impactLabelKey, impactMark, lanesOf, lifeWindow, overlaps, placeOf, shifted, ticksOf, windowAt, windowText, yearEvents, zoomedIn, zoomedOut,
} from './lifeTimeline';

const event = (date: string, impact: LifeEvent['impact'], areaId: number | null = 3): LifeEvent => ({
  id: 1, entryId: 1, date, title: null, excerpt: '', areaId, impact, photos: [],
});

describe('life timeline', () => {
  it('names and marks impacts so they read without colour', () => {
    expect([-2, -1, 0, 1, 2].map(impactLabelKey)).toEqual(['lifeEventImpact_minus2', 'lifeEventImpact_minus1', 'lifeEventImpact_0', 'lifeEventImpact_1', 'lifeEventImpact_2']);
    expect([-2, -1, 0, 1, 2].map(impactMark)).toEqual(['▼▼', '▼', '●', '▲', '▲▲']);
  });

  it('opens on the whole life, from the decade of the first thing dated to the end of this year', () => {
    expect(lifeWindow('1994-03-14', '2026-12-06')).toEqual({ zoom: 'life', start: '1990-01-01', end: '2026-12-31' });
    expect(lifeWindow(null, '2026-12-06')).toEqual({ zoom: 'life', start: '2020-01-01', end: '2026-12-31' });
    expect(lifeWindow('2030-01-01', '2026-12-06').start).toBe('2020-01-01');
  });

  it('zooms in to a decade, a year and a month around a day, out again, and moves at each zoom', () => {
    const life = lifeWindow('1994-03-14', '2026-12-06');
    const decade = zoomedIn(life, '2021-06-25');
    expect(decade).toEqual({ zoom: 'decade', start: '2020-01-01', end: '2029-12-31' });
    const year = zoomedIn(decade, '2021-06-25');
    expect(year).toEqual({ zoom: 'year', start: '2021-01-01', end: '2021-12-31' });
    const month = zoomedIn(year, '2021-06-25');
    expect(month).toEqual({ zoom: 'month', start: '2021-06-01', end: '2021-06-30' });
    expect(zoomedIn(month, '2021-06-25')).toEqual(month);
    expect(zoomedIn(year, '1999-01-01')).toEqual({ zoom: 'month', start: '2021-01-01', end: '2021-01-31' });
    expect(zoomedOut(month, life)).toEqual(year);
    expect(zoomedOut(year, life)).toEqual(decade);
    expect(zoomedOut(decade, life)).toBe(life);
    expect(shifted(month, -1)).toEqual({ zoom: 'month', start: '2021-05-01', end: '2021-05-31' });
    expect(shifted(windowAt('month', '2021-12-03'), 1)).toEqual({ zoom: 'month', start: '2022-01-01', end: '2022-01-31' });
    expect(shifted(year, 1).start).toBe('2022-01-01');
    expect(shifted(decade, -1).start).toBe('2010-01-01');
    expect(shifted(life, 1)).toBe(life);
  });

  it('places days and spans across the window, cut at its edges, an ongoing span up to today', () => {
    const year = windowAt('year', '2021-03-01');
    expect(placeOf(year, '2021-01-01')).toBe(0);
    expect(placeOf(year, '2021-07-02')).toBeCloseTo(182 / 365);
    expect(overlaps(year, '2020-05-01', '2021-01-01')).toBe(true);
    expect(overlaps(year, '2022-01-01')).toBe(false);
    expect(boxOf(year, '2020-05-01', null, '2021-12-31')).toEqual({ left: 0, width: 1 });
    expect(boxOf(year, '2021-12-31', '2023-01-01', '2026-12-06')).toEqual({ left: 364 / 365, width: expect.closeTo(1 / 365) });
    expect(boxOf(year, '2019-01-01', '2019-02-01', '2026-12-06')).toBeNull();
  });

  it('puts spans that overlap on rows of their own', () => {
    const spans = [{ start: '2010-01-01', end: '2014-12-31' }, { start: '2012-01-01', end: null }, { start: '2015-01-01', end: '2016-01-01' }];
    const lanes = lanesOf(spans, '2026-12-06');
    expect(spans.map((span) => lanes.get(span))).toEqual([0, 1, 0]);
  });

  it('marks decades, years, months and days, and names the window', () => {
    expect(ticksOf(lifeWindow('1994-01-01', '2026-12-06'), 'en').map((tick) => tick.label)).toEqual(['1990', '1995', '2000', '2005', '2010', '2015', '2020', '2025']);
    expect(ticksOf(lifeWindow('1950-01-01', '2026-12-06'), 'en').map((tick) => tick.label).slice(0, 3)).toEqual(['1950', '1960', '1970']);
    expect(ticksOf(windowAt('decade', '2021-01-01'), 'en')).toHaveLength(10);
    expect(ticksOf(windowAt('year', '2021-01-01'), 'fr')[1]).toEqual({ day: '2021-02-01', label: 'févr.' });
    expect(ticksOf(windowAt('month', '2024-02-10'), 'en').at(-1)).toEqual({ day: '2024-02-29', label: '29', weekStart: false });
    // 5 February 2024 is a Monday, the week start unless the profile says otherwise
    expect(ticksOf(windowAt('month', '2024-02-10'), 'en').filter((tick) => tick.weekStart).map((tick) => tick.label)).toEqual(['5', '12', '19', '26']);
    expect(windowText(windowAt('month', '2024-02-10'), 'en')).toBe('February 2024');
    expect(windowText(windowAt('year', '2024-02-10'), 'en')).toBe('2024');
    expect(windowText(windowAt('decade', '2024-02-10'), 'en')).toBe('2020–2029');
  });

  it('sorts a year’s events into achievements and misfortunes, in one area or all', () => {
    const events = [event('2021-06-25', 2), event('2021-03-02', -1, 4), event('2021-08-01', 0), event('2020-01-01', 1)];
    expect(yearEvents(events, 2021)).toEqual({ achievements: [events[0]], misfortunes: [events[1]] });
    expect(yearEvents(events, 2021, 4)).toEqual({ achievements: [], misfortunes: [events[1]] });
    expect(eventYears(events)).toEqual([2021, 2020]);
  });
});

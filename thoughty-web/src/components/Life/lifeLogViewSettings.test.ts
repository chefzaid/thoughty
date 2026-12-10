import { describe, expect, it } from 'vitest';

import { DEFAULT_LOG_VIEW, readLogView, saveLogView } from './lifeLogViewSettings';

describe('a log’s view, kept in the browser', () => {
  it('reads back what was kept for each log, and the defaults for another', () => {
    saveLogView(4, { view: 'cards', sort: 'field:31', filter: 'wishlist', groupBy: '32', only: '32:1' });
    saveLogView(5, { ...DEFAULT_LOG_VIEW, view: 'records' });
    expect(readLogView(4)).toEqual({ view: 'cards', sort: 'field:31', filter: 'wishlist', groupBy: '32', only: '32:1' });
    expect(readLogView(5).view).toBe('records');
    expect(readLogView(6)).toEqual(DEFAULT_LOG_VIEW);
  });

  it('drops what the panel does not offer, and anything unreadable', () => {
    localStorage.setItem('thoughty.lifeLogViews', JSON.stringify({ 'log:4': { view: 'map', sort: 'price', filter: 'maybe', groupBy: '<b>', only: 'x:y' } }));
    expect(readLogView(4)).toEqual(DEFAULT_LOG_VIEW);
    localStorage.setItem('thoughty.lifeLogViews', '{not json');
    expect(readLogView(4)).toEqual(DEFAULT_LOG_VIEW);
    saveLogView(4, { ...DEFAULT_LOG_VIEW, view: 'calendar' });
    expect(readLogView(4).view).toBe('calendar');
  });

  it('keeps the latest hundred logs', () => {
    for (let logId = 1; logId <= 101; logId += 1) saveLogView(logId, { ...DEFAULT_LOG_VIEW, view: 'cards' });
    saveLogView(1, { ...DEFAULT_LOG_VIEW, view: 'matrix' });
    expect(readLogView(2)).toEqual(DEFAULT_LOG_VIEW);
    expect(readLogView(1).view).toBe('matrix');
    expect(readLogView(101).view).toBe('cards');
    expect(Object.keys(JSON.parse(localStorage.getItem('thoughty.lifeLogViews')!) as object)).toHaveLength(100);
  });
});

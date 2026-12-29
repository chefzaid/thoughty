import { describe, expect, it } from 'vitest';

import {
  DEFAULT_LOG_VIEW,
  deleteSavedLogView,
  matchesSavedLogView,
  MAX_SAVED_LOG_VIEWS,
  readLogView,
  readSavedLogViews,
  saveLogView,
  saveNamedLogView,
} from './lifeLogViewSettings';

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

  it('saves, updates by name, matches, caps and deletes named views per log', () => {
    localStorage.clear();
    const saved = saveNamedLogView(4, 'Asia wishlist', {
      view: 'cards',
      sort: 'title',
      filter: 'wishlist',
      groupBy: '32',
      only: '32:2',
      query: 'japan',
    });
    expect(saved).toHaveLength(1);
    expect(readSavedLogViews(4)[0]).toMatchObject({ name: 'Asia wishlist', view: 'cards', filter: 'wishlist', query: 'japan' });
    expect(matchesSavedLogView(saved[0]!, { view: 'cards', sort: 'title', filter: 'wishlist', groupBy: '32', only: '32:2', query: 'japan' })).toBe(true);
    expect(matchesSavedLogView(saved[0]!, { ...DEFAULT_LOG_VIEW, query: '' })).toBe(false);

    // Updating by case-insensitive name replaces in place
    const updated = saveNamedLogView(4, 'asia wishlist', { ...DEFAULT_LOG_VIEW, view: 'timeline', query: '' });
    expect(updated).toHaveLength(1);
    expect(updated[0]).toMatchObject({ id: saved[0]!.id, name: 'asia wishlist', view: 'timeline', query: '' });

    // Deleting removes it cleanly
    expect(deleteSavedLogView(4, saved[0]!.id)).toEqual([]);
    expect(readSavedLogViews(4)).toEqual([]);

    // Enforces MAX_SAVED_LOG_VIEWS per log
    for (let index = 1; index <= MAX_SAVED_LOG_VIEWS + 2; index += 1) {
      saveNamedLogView(9, `View ${index}`, { ...DEFAULT_LOG_VIEW, query: '' });
    }
    expect(readSavedLogViews(9)).toHaveLength(MAX_SAVED_LOG_VIEWS);
  });
});

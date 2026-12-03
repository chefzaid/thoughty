import { renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { journalSituation, useAnswerStillWanted } from './useAnswerStillWanted';

describe('journalSituation', () => {
  it('reads the page, the address but its entry link, in any order, and the filters', () => {
    const filters = { favorites: true };
    expect(journalSituation('journal', new URLSearchParams('layout=calendar&diary=all&entry=4'), filters))
      .toBe(journalSituation('journal', new URLSearchParams('diary=all&layout=calendar'), filters));
    expect(journalSituation('journal', new URLSearchParams('diary=all'), filters))
      .not.toBe(journalSituation('journal', new URLSearchParams('diary=all&layout=calendar'), filters));
    expect(journalSituation('journal', new URLSearchParams('diary=all'), filters))
      .not.toBe(journalSituation('journal', new URLSearchParams('diary=all'), { favorites: false }));
    expect(journalSituation('journal', new URLSearchParams('diary=all'), filters))
      .not.toBe(journalSituation('stats', new URLSearchParams('diary=all'), filters));
  });
});

describe('useAnswerStillWanted', () => {
  it('keeps an answer while the situation is the one it was asked in, and drops it once it changes or the asker is gone', () => {
    const { result, rerender, unmount } = renderHook(({ situation }) => useAnswerStillWanted(situation), {
      initialProps: { situation: 'list' },
    });

    const askedInList = result.current();
    expect(askedInList()).toBe(true);
    rerender({ situation: 'calendar' });
    expect(askedInList()).toBe(false);

    const askedInCalendar = result.current();
    rerender({ situation: 'calendar' });
    expect(askedInCalendar()).toBe(true);
    // Back where it was asked is still a move: the writer did something meanwhile
    rerender({ situation: 'list' });
    rerender({ situation: 'calendar' });
    expect(askedInCalendar()).toBe(false);

    const askedBeforeLeaving = result.current();
    unmount();
    expect(askedBeforeLeaving()).toBe(false);
  });
});

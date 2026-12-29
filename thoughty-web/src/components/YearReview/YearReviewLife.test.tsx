import { render, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { LifeLog, LifeLogItem } from '../../services/api';
import { getTranslation } from '../../utils/translations';
import type { LifeScoreBoard } from '../Life/lifeAreaScores';
import { area } from '../Life/life.test-helpers';
import YearReviewLife from './YearReviewLife';

const scores = vi.hoisted(() => ({ current: null as unknown }));
const timeline = vi.hoisted(() => ({ current: null as unknown }));
const useLifeScoreDataMock = vi.hoisted(() => vi.fn(() => scores.current));
const useLifeTimelineMock = vi.hoisted(() => vi.fn(() => timeline.current));
vi.mock('../Life/useLifeScores', () => ({ useLifeScoreData: useLifeScoreDataMock }));
vi.mock('../Life/useLifeTimeline', () => ({ useLifeTimeline: useLifeTimelineMock }));

const t = (key: string, params?: Record<string, string | number>) => getTranslation('en', key, params);
const board = (span: LifeScoreBoard['span'], life: [string, number][], areas: LifeScoreBoard['areas'] = []): LifeScoreBoard => ({ span, periods: [], areas, life: new Map(life) });
const books = { id: 3, areaId: 1, name: 'Books' } as LifeLog;
const item = (id: number, title: string, occurredOn: string) => ({ id, title, occurredOn, status: 'done' }) as LifeLogItem;

function renderLife(quiet = false) {
  const { container } = render(<MemoryRouter><YearReviewLife year={2025} language="en" quiet={quiet} t={t} /></MemoryRouter>);
  return within(container).getByRole('region', { name: 'Life tracking in 2025' });
}

describe('YearReviewLife', () => {
  beforeEach(() => {
    const boards = {
      year: board('year', [['2025', 7.25]], [{ area: area({ id: 2, name: 'Work', icon: '💼' }), scores: new Map([['2025', 8]]) }]),
      month: board('month', [['2025-02', 8.5], ['2025-03', 5.5]]),
    };
    scores.current = { ready: true, failed: false, scored: true, boardOf: (span: 'year' | 'month') => boards[span] };
    timeline.current = { ready: true, failed: false, items: [{ item: item(1, 'Dune', '2025-03-02'), log: books }, { item: item(2, 'Emma', '2025-01-20'), log: books }] };
  });

  it('shows the year’s life score, each area’s, the best and hardest months, and what each log did', () => {
    const section = renderLife();
    expect(useLifeScoreDataMock).toHaveBeenCalledWith(true, { excludeSensitive: true });
    expect(useLifeTimelineMock).toHaveBeenCalledWith({ excludeSensitive: true });
    expect(within(section).getByText('Your life score: 7.3 out of 10')).toHaveClass('privacy-text');
    expect(section).toHaveTextContent('💼 Work8.0 out of 10');
    expect(within(section).getByText('Your best month was February 2025 (8.5), your hardest March 2025 (5.5).')).toBeInTheDocument();
    expect(within(section).getByRole('heading', { level: 3, name: 'Done this year' })).toBeInTheDocument();
    expect(within(section).getByText('2 in Books')).toBeInTheDocument();
    expect(within(section).getByText('Emma, Dune')).toHaveClass('privacy-text');
    expect(within(section).getByRole('link', { name: 'Area scores' })).toHaveAttribute('href', '/life/scores');
  });

  it('leaves the counts out in quiet mode, and says when the year has nothing', () => {
    expect(renderLife(true)).toHaveTextContent('BooksEmma, Dune');
    scores.current = { ready: true, failed: false, scored: false, boardOf: () => board('year', []) };
    timeline.current = { ready: true, failed: false, items: [] };
    expect(within(renderLife()).getByText('Nothing was tracked in 2025.')).toBeInTheDocument();
  });

  it('says when Life tracking cannot be read', () => {
    scores.current = { ready: false, failed: true, scored: false, boardOf: () => board('year', []) };
    expect(within(renderLife()).getByText(t('lifeLoadFailed'))).toBeInTheDocument();
  });
});

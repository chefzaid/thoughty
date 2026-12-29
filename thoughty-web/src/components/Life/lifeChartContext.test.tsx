import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import type { LifeEra, LifeEvent, LifeValue } from '../../services/api';
import { metric, t } from './life.test-helpers';
import { areaChartContext, chartPlace, placeContext, withMarkers } from './lifeChartContext';
import type { LifeChartData } from './lifeCharts';
import LifeTrendChart from './LifeTrendChart';

const era = (overrides: Partial<LifeEra>): LifeEra => ({
  id: 1, name: 'With Sam', startDate: '2026-02-01', endDate: null, color: null, emoji: null, note: null, areaId: 2, state: 'In a relationship', rating: null, createdAt: '', updatedAt: '', ...overrides,
});
const event = (overrides: Partial<LifeEvent>): LifeEvent => ({ id: 1, entryId: 1, date: '2026-01-16', title: 'Breakup', excerpt: '', areaId: 2, impact: -1, photos: [], ...overrides });
const bounds = [{ first: '2026-01-01', last: '2026-01-31' }, { first: '2026-02-01', last: '2026-02-28' }, { first: '2026-03-01', last: '2026-03-31' }];

describe('state spans and life events on an area’s charts', () => {
  it('takes the area’s state spans, the eras of no area and the area’s life events', () => {
    const eras = [era({ rating: 5 }), era({ id: 2, state: null }), era({ id: 3, areaId: 4 }), era({ id: 4, areaId: null, state: null, name: 'University', startDate: '2025-09-01', endDate: '2026-06-30' })];
    const context = areaChartContext(2, eras, [event({}), event({ id: 2, areaId: null }), event({ id: 3, title: null, impact: 2 })], '2026-03-10', t);
    expect(context.bands).toEqual([
      { key: 'era-1', label: 'In a relationship · With Sam · 5/5', start: '2026-02-01', end: null },
      { key: 'era-4', label: 'University', start: '2025-09-01', end: '2026-06-30' },
    ]);
    expect(context.marks).toEqual([
      { key: 'event-1', label: 'Breakup', date: '2026-01-16', impact: -1 },
      { key: 'event-3', label: 'Untitled entry', date: '2026-01-16', impact: 2 },
    ]);
  });

  it('places days by the periods’ days, and leaves out what falls outside the chart', () => {
    expect(chartPlace(bounds, '2026-01-01')).toBe(0);
    expect(chartPlace(bounds, '2026-02-15')).toBeCloseTo((1 + 14 / 28) / 3);
    expect(chartPlace(bounds, '2025-12-31')).toBeNull();
    const placed = placeContext(bounds, {
      bands: [{ key: 'a', label: 'Employed', start: '2025-06-01', end: '2026-01-31' }, { key: 'b', label: 'Later', start: '2027-01-01', end: null }],
      marks: [{ key: 'm', label: 'Breakup', date: '2026-03-01', impact: -2 }, { key: 'n', label: 'Gone', date: '2024-01-01', impact: 1 }],
      today: '2026-03-10',
    }, 'en', t);
    expect(placed.bands).toEqual([expect.objectContaining({ key: 'a', left: 0, text: 'Employed, June 1, 2025 to January 31, 2026' })]);
    expect(placed.marks).toEqual([expect.objectContaining({ key: 'm', left: 2 / 3, mark: '▼▼', tone: 'hard' })]);
    expect(placed.text).toBe('States: Employed, June 1, 2025 to January 31, 2026. Life events: Breakup, March 1, 2026, Very hard.');
    expect(placeContext([], { bands: [], marks: [], today: '2026-03-10' }, 'en', t)).toEqual({ bands: [], marks: [], text: '' });
  });

  it('adds the markers typed beside the metric’s values, at the middle of their period, and says them apart', () => {
    const value = (metricId: number, period: string, marker?: string): LifeValue => ({ metricId, period, value: 2, text: null, notApplicable: false, counted: false, ...(marker !== undefined && { marker }) });
    const context = withMarkers(areaChartContext(2, [], [event({})], '2026-03-10', t), metric({ id: 5 }), [value(5, '2026-02', 'met Sam'), value(5, '2026-03', ''), value(5, '2026-01'), value(6, '2026-01', 'not this one')], t);
    expect(context.marks.slice(1)).toEqual([
      { key: 'marker-5-2026-02', label: 'met Sam', date: '2026-02-14', impact: null },
      { key: 'marker-5-2026-03', label: 'Marker', date: '2026-03-16', impact: null },
    ]);
    const placed = placeContext(bounds, context, 'en', t);
    expect(placed.marks.map((mark) => [mark.key, mark.mark, mark.tone])).toEqual([['event-1', '▼', 'hard'], ['marker-5-2026-02', '|', 'marker'], ['marker-5-2026-03', '|', 'marker']]);
    expect(placed.text).toBe('Life events: Breakup, January 16, 2026, Hard. Markers: met Sam, February 14, 2026; Marker, March 16, 2026.');
    const none = areaChartContext(2, [], [], '2026-03-10', t);
    expect(withMarkers(none, metric({ id: 5 }), [value(5, '2026-01')], t)).toBe(none);
  });

  it('draws them behind the lines, says them in the description and under the table', async () => {
    const user = userEvent.setup();
    const data: LifeChartData = {
      title: 'Happiness', periodHeader: 'Period', periods: ['Jan', 'Feb', 'Mar'], ticks: [], series: [{ key: 'values', name: 'Happiness', values: [3, 4, 5] }],
      scale: { low: 1, high: 5 }, levels: [1, 5], format: String, formatLevel: String, bounds,
    };
    const { container } = render(<LifeTrendChart data={data} context={areaChartContext(2, [era({})], [event({})], '2026-03-10', t)} language="en" t={t} />);
    expect(screen.getByRole('img', { name: 'Happiness' })).toHaveAccessibleDescription(/States: In a relationship · With Sam, since February 1, 2026\. Life events: Breakup, January 16, 2026, Hard\.$/);
    expect(container.querySelector('.life-chart-band')).toHaveTextContent('In a relationship · With Sam');
    expect(container.querySelector('.life-chart-event--hard')).toHaveTextContent('▼');
    await user.click(screen.getByRole('button', { name: 'Show as table' }));
    expect(screen.getByText(/^States: In a relationship/)).toHaveClass('privacy-text');
  });
});

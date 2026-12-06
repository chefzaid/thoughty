import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { t } from './life.test-helpers';
import type { LifeChartData } from './lifeCharts';
import LifeHeatTable from './LifeHeatTable';
import type { LifeHeatData, LifeWheelData } from './lifeScoreCharts';
import LifeTrendChart from './LifeTrendChart';
import LifeWheel from './LifeWheel';

const wheel = (axes: string[], rings: { name: string; values: (number | null)[] }[]): LifeWheelData => ({
  title: 'Wheel of life',
  axes: axes.map((name) => ({ key: name, name })),
  rings: rings.map((ring) => ({ key: ring.name, ...ring })),
  format: (score) => `${score.toFixed(1)} out of 10`,
  short: (score) => score.toFixed(1),
});

describe('the wheel of life', () => {
  it('draws a ring per period, read out area by area, and shows the scores and changes as a table', async () => {
    const user = userEvent.setup();
    render(<LifeWheel data={wheel(['Work', 'Health', 'Friends'], [{ name: '2026', values: [8, 6, null] }, { name: '2025', values: [6.5, 7, 4] }])} t={t} />);

    const image = screen.getByRole('img', { name: 'Wheel of life' });
    expect(image).toHaveAccessibleDescription('2026: Work 8.0 out of 10, Health 6.0 out of 10, Friends No data. 2025: Work 6.5 out of 10, Health 7.0 out of 10, Friends 4.0 out of 10.');
    expect(image.querySelectorAll('polygon.life-wheel-ring')).toHaveLength(2);
    expect(image.querySelectorAll('circle.life-wheel-point')).toHaveLength(5);

    await user.click(screen.getByRole('button', { name: 'Show as table' }));
    const table = screen.getByRole('table', { name: 'Wheel of life' });
    expect(within(table).getAllByRole('columnheader').map((header) => header.textContent)).toEqual(['Area', '2026', '2025', 'Change']);
    expect(within(table).getAllByRole('row')[1]).toHaveTextContent('Work8.0 out of 106.5 out of 10+1.5');
    expect(within(table).getAllByRole('row')[2]).toHaveTextContent('Health6.0 out of 107.0 out of 10−1.0');
    expect(within(table).getAllByRole('row')[3]).toHaveTextContent('Friends—No data4.0 out of 10—No data');
  });

  it('shows the scores as a table when fewer than three areas have one, named by a heading outside', () => {
    render(<><h3 id="outside">Balance</h3><LifeWheel data={wheel(['Work', 'Health'], [{ name: '2026', values: [5, 5] }])} labelledBy="outside" t={t} /></>);
    expect(screen.getByText('The wheel needs three areas with a score. Here are the scores as a table.')).toBeInTheDocument();
    expect(screen.getByRole('table', { name: 'Balance' })).toHaveTextContent('Work5.0 out of 10');
    expect(screen.queryByRole('button', { name: 'Show as table' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Wheel of life' })).not.toBeInTheDocument();
  });
});

describe('the heatmap and the bar chart', () => {
  it('writes each value in its coloured cell', () => {
    const data: LifeHeatData = {
      title: 'Scores month by month',
      rowHeader: 'Area',
      columns: [{ key: '2026-01', label: 'Jan', full: 'January 2026' }],
      rows: [{ key: 'life', name: 'Life score', cells: [{ text: '7.5', heat: { tone: 'good', level: 3 } }] }, { key: '1', name: 'Work', cells: [{ text: null, heat: null }] }],
    };
    render(<LifeHeatTable data={data} t={t} />);
    const table = screen.getByRole('table', { name: 'Scores month by month' });
    expect(within(table).getByRole('cell', { name: '7.5' })).toHaveClass('life-heat life-heat--good-3');
    expect(within(table).getByRole('columnheader', { name: 'Jan' }).querySelector('abbr')).toHaveAttribute('title', 'January 2026');
    expect(within(table).getAllByRole('row')[2]).toHaveTextContent('Work—No data');
  });

  it('draws bars side by side in each period, standing on zero', () => {
    const data: LifeChartData = {
      title: 'Writing activity',
      periodHeader: 'Period',
      periods: ['Jan', 'Feb'],
      ticks: [{ index: 0, label: 'Jan' }],
      series: [{ key: 'a', name: 'Entries', values: [3, null] }, { key: 'b', name: 'Words', values: [1, 2] }],
      scale: { low: 0, high: 4 },
      levels: [0, 2, 4],
      format: String,
      formatLevel: String,
    };
    render(<LifeTrendChart data={data} kind="bar" t={t} />);
    const image = screen.getByRole('img', { name: 'Writing activity' });
    expect(image.querySelectorAll('rect.life-chart-bar')).toHaveLength(3);
    expect(image.querySelectorAll('polyline')).toHaveLength(0);
    expect(image.querySelectorAll('.life-chart-marker')).toHaveLength(0);
  });
});

import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { metricCalendar } from './lifeCalendarChart';
import LifeCalendarChart from './LifeCalendarChart';
import { area, metric, t } from './life.test-helpers';
import { lifeMetricStats } from './lifeStats';
import { lifeWords } from './lifeCells';

const dailyMetric = metric({ id: 3, areaId: 1, name: 'Stretched', type: 'boolean', frequency: 'day', minValue: 0, maxValue: 1, labels: [] });
const monthlyMetric = metric({ id: 1, areaId: 1, name: 'Happiness', frequency: 'month' });
const homeArea = area({ id: 1, name: 'Life' });
const words = lifeWords(t);

describe('metricCalendar & LifeCalendarChart', () => {
  it('returns null for non-daily metrics or daily metrics without values', () => {
    const monthly = lifeMetricStats(homeArea, monthlyMetric, [monthlyMetric], new Map([['1:2026-11', { metricId: 1, period: '2026-11', value: 4, text: null, notApplicable: false, counted: false }]]), '2026-12-06').current;
    expect(metricCalendar(monthly, words, '2026-12-06', 'monday', 'en', t)).toBeNull();

    const emptyDaily = lifeMetricStats(homeArea, dailyMetric, [dailyMetric], new Map(), '2026-12-06').current;
    expect(metricCalendar(emptyDaily, words, '2026-12-06', 'monday', 'en', t)).toBeNull();
  });

  it('builds a 1-year daily grid aligned to the writer’s week start and toggles to a table', async () => {
    const user = userEvent.setup();
    const values = new Map([
      ['3:2026-12-04', { metricId: 3, period: '2026-12-04', value: 1, text: null, notApplicable: false, counted: false }],
      ['3:2026-12-05', { metricId: 3, period: '2026-12-05', value: 0, text: null, notApplicable: false, counted: false }],
    ]);
    const series = lifeMetricStats(homeArea, dailyMetric, [dailyMetric], values, '2026-12-06').current;
    const data = metricCalendar(series, words, '2026-12-06', 'sunday', 'en', t);
    expect(data).not.toBeNull();
    expect(data!.weekdayLabels[0]).toMatch(/^Sun/i);
    expect(data!.rows.map((row) => [row.day, row.text])).toEqual([
      ['2026-12-04', 'Yes'],
      ['2026-12-05', 'No'],
    ]);

    const { container } = render(<LifeCalendarChart data={data!} t={t} />);
    expect(screen.getByRole('img', { name: 'Stretched over time' })).toHaveAccessibleDescription(/2 recorded days/);
    expect(container.querySelectorAll('.life-calendar-cell.life-heat')).toHaveLength(2);

    await user.click(screen.getByRole('button', { name: 'Show as table' }));
    const table = screen.getByRole('table', { name: 'Stretched over time' });
    expect(within(table).getByRole('columnheader', { name: 'Day' })).toBeInTheDocument();
    expect(within(table).getByText('Yes')).toBeInTheDocument();
    expect(within(table).getByText('No')).toBeInTheDocument();
  });

  it('anchors on the latest recorded day when all values are older than a year', () => {
    const values = new Map([
      ['3:2023-06-15', { metricId: 3, period: '2023-06-15', value: 1, text: null, notApplicable: false, counted: false }],
    ]);
    const series = lifeMetricStats(homeArea, dailyMetric, [dailyMetric], values, '2026-12-06').current;
    const data = metricCalendar(series, words, '2026-12-06', 'monday', 'en', t);
    expect(data?.rows).toEqual([expect.objectContaining({ day: '2023-06-15', text: 'Yes' })]);
  });
});

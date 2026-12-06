import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { LifeValue } from '../../services/api';
import LifeScoresPage from './LifeScoresPage';
import { area, lifeServiceMock, metric, ok, renderLife, t } from './life.test-helpers';

const service = vi.hoisted(() => ({ current: null as unknown }));
vi.mock('../../hooks/useAuthenticatedService', () => ({ useAuthenticatedService: () => service.current }));
vi.mock('../../utils/timeZone', async (importOriginal) => ({ ...await importOriginal<typeof import('../../utils/timeZone')>(), writersTimeZone: () => 'Europe/Paris' }));

const value = (metricId: number, period: string, number: number): LifeValue => ({ metricId, period, value: number, text: null, notApplicable: false, counted: false });
let life: ReturnType<typeof lifeServiceMock>;

describe('LifeScoresPage', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-03-10T12:00:00'));
    life = lifeServiceMock();
    service.current = life;
    life.areas.mockResolvedValue(ok({
      areas: [area({ id: 1, name: 'Work', scoreWeight: 2 }), area({ id: 2, name: 'Health' }), area({ id: 3, name: 'Friends' }), area({ id: 4, name: 'Notes' })],
      limit: 50,
    }));
    life.inputs.mockResolvedValue(ok({
      metrics: [metric({ id: 1, areaId: 1 }), metric({ id: 2, areaId: 2 }), metric({ id: 3, areaId: 3 }), metric({ id: 4, areaId: 4, type: 'text' })],
      logs: [],
    }));
    life.values.mockImplementation(async (areaId: number) => ok({
      values: {
        1: [value(1, '2025-12', 3), value(1, '2026-01', 5), value(1, '2026-02', 4)],
        2: [value(2, '2025-12', 5), value(2, '2026-01', 3), value(2, '2026-02', 1)],
        3: [value(3, '2025-12', 1), value(3, '2026-02', 5)],
      }[areaId] ?? [],
    }));
  });

  afterEach(() => vi.useRealTimers());

  it('charts the life score and each area’s, as lines, bars or a heatmap, a year of months at a time', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderLife(<LifeScoresPage t={t} />, '/life/scores');

    expect(await screen.findByRole('heading', { level: 1, name: 'Area scores' })).toBeInTheDocument();
    const chart = await screen.findByRole('img', { name: 'Scores month by month' });
    expect(chart).toHaveAccessibleDescription(/^Life score: from Jan 2026 to Feb 2026, lowest 6\.3 out of 10, highest 8\.3 out of 10, latest 6\.3 out of 10\./);
    expect(life.values).not.toHaveBeenCalledWith(4);
    await user.selectOptions(screen.getByLabelText('Year'), '2025');
    expect(screen.getByRole('img', { name: 'Scores month by month' })).toHaveAccessibleDescription(/^Life score: from Dec 2025 to Dec 2025/);

    await user.selectOptions(screen.getByLabelText('Chart'), 'heatmap');
    const heat = screen.getByRole('table', { name: 'Scores month by month' });
    expect(within(heat).getAllByRole('rowheader').map((header) => header.textContent)).toEqual(['Life score', 'Work', 'Health', 'Friends']);

    await user.selectOptions(screen.getAllByLabelText('Periods')[0]!, 'year');
    await user.selectOptions(screen.getByLabelText('Chart'), 'bar');
    expect(screen.getByRole('img', { name: 'Scores year by year' }).querySelectorAll('rect.life-chart-bar').length).toBeGreaterThan(0);
  });

  it('draws the wheel of life for any period, beside the one before or another chosen', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderLife(<LifeScoresPage t={t} />, '/life/scores');

    const wheel = await screen.findByRole('img', { name: 'Wheel of life' });
    expect(wheel).toHaveAccessibleDescription('2026: Work 8.8 out of 10, Health 2.5 out of 10, Friends 10.0 out of 10. 2025: Work 5.0 out of 10, Health 10.0 out of 10, Friends 0.0 out of 10.');
    const section = screen.getByRole('region', { name: 'Wheel of life' });
    await user.selectOptions(within(section).getByLabelText('Periods'), 'month');
    expect(within(section).getByLabelText('Period')).toHaveValue('2026-02');
    expect(within(section).getByLabelText('Compare with')).toHaveValue('2026-01');
    await user.selectOptions(within(section).getByLabelText('Compare with'), '');
    expect(screen.getByRole('img', { name: 'Wheel of life' })).toHaveAccessibleDescription('February 2026: Work 7.5 out of 10, Health 0.0 out of 10, Friends 10.0 out of 10.');
    await user.selectOptions(within(section).getByLabelText('Period'), '2025-12');
    expect(within(section).getByLabelText('Compare with')).toHaveValue('');
  });

  it('says where scores come from when no metric has one', async () => {
    life.inputs.mockResolvedValue(ok({ metrics: [metric({ id: 4, areaId: 4, type: 'text' })], logs: [] }));
    renderLife(<LifeScoresPage t={t} />, '/life/scores');
    expect(await screen.findByText(/No area has a score yet/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Dashboards' })).toHaveAttribute('href', '/life/dashboard');
  });
});

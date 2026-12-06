import { screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { LifeValue } from '../../services/api';
import { area, lifeServiceMock, metric, ok, renderLife, t } from '../Life/life.test-helpers';
import StatsLifeRecordsPanel from './StatsLifeRecordsPanel';

const service = vi.hoisted(() => ({ current: null as unknown }));
vi.mock('../../hooks/useAuthenticatedService', () => ({ useAuthenticatedService: () => service.current }));
vi.mock('../../utils/timeZone', async (importOriginal) => ({ ...await importOriginal<typeof import('../../utils/timeZone')>(), writersTimeZone: () => 'Europe/Paris' }));

const value = (metricId: number, period: string, number: number): LifeValue => ({ metricId, period, value: number, text: null, notApplicable: false, counted: false });

describe('StatsLifeRecordsPanel', () => {
  let life: ReturnType<typeof lifeServiceMock>;

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-06T12:00:00'));
    life = lifeServiceMock();
    service.current = life;
    life.areas.mockResolvedValue(ok({ areas: [area({ id: 1, name: 'Life' }), area({ id: 2, name: 'Old', archived: true })], limit: 50 }));
  });

  afterEach(() => vi.useRealTimers());

  it('lists the metrics whose latest period is among their three best, best first, each a way to its area', async () => {
    life.inputs.mockResolvedValue(ok({
      metrics: [
        metric({ id: 1, name: 'Happiness' }),
        metric({ id: 2, name: 'Stress', direction: 'lower' }),
        metric({ id: 3, name: 'Sleep', frequency: 'day' }),
        metric({ id: 4, name: 'Calm' }),
        metric({ id: 5, areaId: 2, name: 'Before' }),
      ],
      logs: [],
    }));
    life.values.mockResolvedValue(ok({
      values: [
        value(1, '2026-09', 3), value(1, '2026-10', 5), value(1, '2026-11', 4),
        value(2, '2026-09', 3), value(2, '2026-10', 4), value(2, '2026-11', 1),
        value(4, '2026-08', 5), value(4, '2026-09', 5), value(4, '2026-10', 4), value(4, '2026-11', 3), value(4, '2026-12', 1),
      ],
    }));
    renderLife(<StatsLifeRecordsPanel themeClass="dark" language="en" t={t} />, '/stats');

    expect(await screen.findByRole('heading', { name: 'Life records' })).toBeInTheDocument();
    expect(await screen.findByText('November 2026: your best month of 3')).toBeInTheDocument();
    expect(screen.getByText('November 2026: your 2nd best month of 3')).toBeInTheDocument();
    expect(screen.getAllByRole('link').map((link) => link.textContent)).toEqual(['Life › Stress', 'Life › Happiness']);
    expect(screen.getAllByRole('link')[0]).toHaveAttribute('href', '/life/1');
    expect(life.values).toHaveBeenCalledTimes(1);
  });

  it('says when no latest period is among the best, and shows nothing without a ranked metric', async () => {
    life.inputs.mockResolvedValue(ok({ metrics: [metric({ id: 1 })], logs: [] }));
    life.values.mockResolvedValue(ok({ values: [value(1, '2026-09', 5), value(1, '2026-10', 5), value(1, '2026-11', 4), value(1, '2026-08', 5), value(1, '2026-12', 1)] }));
    const { unmount } = renderLife(<StatsLifeRecordsPanel themeClass="light" language="en" t={t} />, '/stats');
    expect(await screen.findByText('No metric’s latest period is among its three best yet.')).toBeInTheDocument();
    unmount();

    life.inputs.mockResolvedValue(ok({ metrics: [metric({ id: 1, direction: 'neutral' })], logs: [] }));
    const { container } = renderLife(<StatsLifeRecordsPanel themeClass="light" language="en" t={t} />, '/stats');
    await vi.waitFor(() => expect(life.inputs).toHaveBeenCalled());
    expect(container).toBeEmptyDOMElement();
  });
});

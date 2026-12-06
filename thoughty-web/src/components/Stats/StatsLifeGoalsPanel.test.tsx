import { screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { area, lifeServiceMock, metric, ok, renderLife, t } from '../Life/life.test-helpers';
import StatsLifeGoalsPanel from './StatsLifeGoalsPanel';

const service = vi.hoisted(() => ({ current: null as unknown }));
vi.mock('../../hooks/useAuthenticatedService', () => ({ useAuthenticatedService: () => service.current }));
vi.mock('../../utils/timeZone', async (importOriginal) => ({ ...await importOriginal<typeof import('../../utils/timeZone')>(), writersTimeZone: () => 'Europe/Paris' }));

describe('StatsLifeGoalsPanel', () => {
  let life: ReturnType<typeof lifeServiceMock>;

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-06T12:00:00'));
    life = lifeServiceMock();
    service.current = life;
    life.areas.mockResolvedValue(ok({ areas: [area({ id: 1, name: 'Life' })], limit: 50 }));
    life.inputs.mockResolvedValue(ok({ metrics: [metric({ id: 6, name: 'Lifting days', type: 'number', minValue: 0, maxValue: 31, labels: [] })], logs: [] }));
    life.values.mockResolvedValue(ok({ values: [{ metricId: 6, period: '2026-11', value: 140, text: null, notApplicable: false, counted: false }] }));
  });

  afterEach(() => vi.useRealTimers());

  it('shows Life tracking’s goals beside the writing goal, with their progress and a way to the goals page', async () => {
    life.goals.mockResolvedValue(ok({ goals: [{ id: 1, name: null, metricId: 6, logId: null, logFieldId: null, measure: 'total', comparison: 'at_least', target: 150, span: 'year', startsOn: null, endsOn: null }], limit: 50 }));
    renderLife(<StatsLifeGoalsPanel themeClass="dark" language="en" t={t} />, '/stats');

    expect(await screen.findByRole('heading', { name: 'Life goals' })).toBeInTheDocument();
    expect(await screen.findByText('Life › Lifting days')).toBeInTheDocument();
    expect(screen.getByText('Total: at least 150, this year')).toBeInTheDocument();
    expect(await screen.findByRole('progressbar', { name: 'Life › Lifting days: 140 of 150' })).toHaveAttribute('value', '140');
    expect(screen.getByText('On track')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Open goals and habits' })).toHaveAttribute('href', '/life/goals');
  });

  it('says where goals are set while there is none', async () => {
    renderLife(<StatsLifeGoalsPanel themeClass="light" language="en" t={t} />, '/stats');
    expect(await screen.findByText('Set goals on your metrics and logs in Life tracking.')).toBeInTheDocument();
  });
});

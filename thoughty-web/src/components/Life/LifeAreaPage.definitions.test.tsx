import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import LifeAreaPage from './LifeAreaPage';
import { detailOf, lifeServiceMock, metric, ok, renderLife, t, valuesOf } from './life.test-helpers';

const service = vi.hoisted(() => ({ current: null as unknown }));
vi.mock('../../hooks/useAuthenticatedService', () => ({ useAuthenticatedService: () => service.current }));

const quality = { id: 2, name: 'Quality', minValue: 1, maxValue: 5, labels: [{ value: 5, label: 'Excellent' }], metricCount: 0 };
const era = { id: 4, name: 'Company X', startDate: '2019-03-01', endDate: '2021-08-31', color: null, emoji: '💼', note: null, createdAt: '', updatedAt: '' };
const old = metric({ id: 5, maxValue: 10, labels: [], archived: true, endsOn: '2026-02-28', replacedByMetricId: 6, valueCount: 2 });
const happiness = metric({ startsOn: '2026-03-01', replacesMetricId: 5, valueCount: 1 });
const commute = metric({ id: 7, name: 'Commute', type: 'number', frequency: 'year', minValue: null, maxValue: null, labels: [], eraId: 4, startsOn: '2019-03-01', endsOn: '2021-08-31' });
let life: ReturnType<typeof lifeServiceMock>;

describe('LifeAreaPage: scale presets, dates and succession', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-06-15T12:00:00'));
    life = lifeServiceMock();
    service.current = life;
    life.area.mockResolvedValue(ok(detailOf([old, happiness, commute])));
    life.values.mockResolvedValue(valuesOf([
      { metricId: 5, period: '2026-01', value: 8, text: null, notApplicable: false, counted: false },
      { metricId: 6, period: '2026-04', value: 4, text: null, notApplicable: false, counted: false },
      { metricId: 7, period: '2023', value: 12, text: null, notApplicable: false, counted: false },
    ]));
    life.scales.mockResolvedValue(ok({ scales: [quality], limit: 50 }));
    life.list.mockResolvedValue(ok({ lifeEras: [era], limit: 100 }));
    life.createMetric.mockImplementation(async (_areaId, draft) => ok(metric({ id: 9, ...draft })));
    life.succeedMetric.mockImplementation(async (id, draft) => ok({ predecessor: metric({ id, archived: true }), successor: metric({ id: 10, ...draft }) }));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it('greys the periods before a metric’s start with the values of the one it succeeds, and those outside its dates', async () => {
    renderLife(<LifeAreaPage areaId={1} t={t} />, '/life/1');

    const grid = await screen.findByRole('table', { name: 'Happiness' });
    expect(within(grid).getAllByRole('rowheader').map((header) => header.textContent)).toEqual(['2026']);
    const earlier = within(grid).getByText('8').closest('td');
    expect(earlier).toHaveClass('life-grid-earlier');
    expect(within(grid).getByText('Happiness, January 2026: 8, recorded as Happiness (Rating 1–10 · Monthly)')).toHaveClass('sr-only');
    expect(within(grid).getByText('Happiness, February 2026: not tracked then').closest('td')).toHaveClass('life-grid-outside');
    expect(within(grid).getByRole('textbox', { name: 'Happiness, March 2026' })).toBeInTheDocument();
    expect(screen.getByText('Greyed values: Happiness (Rating 1–10 · Monthly), before March 1, 2026')).toBeInTheDocument();
    expect(screen.getByText('Continues Happiness (Rating 1–10 · Monthly), tracked until February 28, 2026')).toBeInTheDocument();
    expect(screen.getByText('Redefined as Happiness from March 1, 2026')).toBeInTheDocument();

    // A value kept outside a metric's dates can still be changed; the years shown end with its dates
    const yearly = screen.getByRole('table', { name: 'Yearly metrics' });
    expect(within(yearly).getByRole('textbox', { name: 'Commute, 2023' }).closest('td')).toHaveClass('life-grid-outside');
    expect(await screen.findByText('Tracked from March 1, 2019 to August 31, 2021, during Company X')).toBeInTheDocument();
  });

  it('adds a rating that follows a scale preset, tracked between dates or during a life era', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderLife(<LifeAreaPage areaId={1} t={t} />, '/life/1');

    await user.click(await screen.findByRole('button', { name: 'Add a metric' }));
    const form = screen.getByRole('group', { name: 'Add a metric' });
    await user.type(within(form).getByRole('textbox', { name: 'Name' }), 'Mood');
    await user.selectOptions(within(form).getByLabelText('Scale'), '2');
    expect(within(form).queryByLabelText('Highest score')).not.toBeInTheDocument();
    expect(within(form).getByText(/Its scale and words come from Quality/)).toHaveTextContent('5 Excellent');
    await user.click(within(form).getByRole('radio', { name: 'Between dates' }));
    await user.type(within(form).getByLabelText('From'), '2026-03-01');
    await user.type(within(form).getByLabelText('Until'), '2026-01-01');
    await user.click(within(form).getByRole('button', { name: 'Add metric' }));
    expect(within(form).getByRole('alert')).toHaveTextContent('The end cannot come before the start.');
    expect(within(form).getByLabelText('From')).toHaveAttribute('aria-invalid', 'true');

    await user.click(within(form).getByRole('radio', { name: 'During a life era' }));
    await user.click(within(form).getByRole('button', { name: 'Add metric' }));
    expect(within(form).getByRole('alert')).toHaveTextContent('Choose a life era.');
    await user.selectOptions(within(form).getByLabelText('Life era'), '4');
    await user.click(within(form).getByRole('button', { name: 'Add metric' }));

    expect(life.createMetric).toHaveBeenCalledWith(1, expect.objectContaining({
      name: 'Mood', type: 'rating', scaleId: 2, minValue: 1, maxValue: 5, labels: quality.labels, startsOn: null, endsOn: null, eraId: 4,
    }));
  });

  it('redefines a metric with values as a successor from a chosen day, its type and frequency open again', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderLife(<LifeAreaPage areaId={1} t={t} />, '/life/1');

    await user.click(await screen.findByRole('button', { name: 'Redefine Happiness' }));
    const form = screen.getByRole('group', { name: 'Redefine Happiness' });
    expect(within(form).getByText(/Happiness is archived with its values/)).toBeInTheDocument();
    expect(within(form).getByLabelText('Type')).toBeEnabled();
    expect(within(form).queryByRole('radio', { name: 'Between dates' })).not.toBeInTheDocument();
    expect(within(form).getByLabelText('New definition from')).toHaveValue('2026-06-01');
    await user.selectOptions(within(form).getByLabelText('Tracked'), 'week');
    await user.clear(within(form).getByLabelText('New definition from'));
    await user.click(within(form).getByRole('button', { name: 'Redefine' }));
    expect(within(form).getByRole('alert')).toHaveTextContent('Choose the day the new definition starts.');
    await user.type(within(form).getByLabelText('New definition from'), '2026-06-15');
    await user.click(within(form).getByRole('button', { name: 'Redefine' }));

    await waitFor(() => expect(life.succeedMetric).toHaveBeenCalledWith(6, expect.objectContaining({ name: 'Happiness', frequency: 'week', startsOn: '2026-06-15', endsOn: null })));
    expect(life.succeedMetric.mock.calls[0]?.[1]).not.toHaveProperty('eraId');
    expect(await screen.findByText('Redefined Happiness. The earlier values stay with the archived metric.')).toBeInTheDocument();
  });
});

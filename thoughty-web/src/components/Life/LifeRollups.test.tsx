import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { LifeLog, LifeValue } from '../../services/api';
import LifeAreaPage from './LifeAreaPage';
import LifeMetricForm from './LifeMetricForm';
import { area, detailOf, lifeServiceMock, metric, ok, renderLife, t, valuesOf } from './life.test-helpers';

const service = vi.hoisted(() => ({ current: null as unknown }));
vi.mock('../../hooks/useAuthenticatedService', () => ({ useAuthenticatedService: () => service.current }));

const value = (metricId: number, period: string, amount: number, counted = false): LifeValue => ({ metricId, period, value: amount, text: null, notApplicable: false, counted });
const steps = metric({ id: 1, name: 'Steps', type: 'number', frequency: 'day', minValue: 0, maxValue: null, labels: [], unit: null, rollup: 'sum', checkIn: true });
const spent = metric({ id: 2, name: 'Travels', type: 'log', frequency: 'year', minValue: null, maxValue: null, labels: [], unit: '€', logId: 40, logFieldId: 41, checkIn: false, position: 1 });
/** Finances (area 2): a monthly savings another area's formula reads. */
const savings = metric({ id: 20, areaId: 2, name: 'Savings', type: 'number', minValue: null, maxValue: null, labels: [], unit: '€' });
const share = metric({ id: 3, name: 'Saved per 1000 steps', type: 'formula', minValue: null, maxValue: null, labels: [], formula: '{20} / {1} * 1000', checkIn: false, position: 2 });
const trips: LifeLog = {
  id: 40, areaId: 3, name: 'Trips', icon: null, position: 0, archived: false, itemCount: 2,
  fields: [
    { id: 41, logId: 40, name: 'Expenses', type: 'money', minValue: 0, maxValue: null, unit: '€', labels: [], position: 0 },
    { id: 42, logId: 40, name: 'Country', type: 'text', minValue: null, maxValue: null, unit: null, labels: [], position: 1 },
    { id: 43, logId: 40, name: 'Category', type: 'choice', minValue: null, maxValue: null, unit: null, labels: [{ value: 1, label: 'Leisure' }, { value: 2, label: 'Work' }], position: 2 },
  ],
};
let life: ReturnType<typeof lifeServiceMock>;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-06-15T12:00:00'));
  life = lifeServiceMock();
  service.current = life;
  life.areas.mockResolvedValue(ok({ areas: [area(), area({ id: 2, name: 'Finances' }), area({ id: 3, name: 'Travels' })], limit: 50 }));
  life.inputs.mockResolvedValue(ok({ metrics: [steps, spent, share, savings], logs: [trips] }));
});

afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
});

describe('roll-ups, log metrics and formulas across areas on an area’s page', () => {
  it('rolls a daily metric up into its months and years, read-only, and works out a formula reading it and another area’s metric', async () => {
    life.area.mockResolvedValue(ok(detailOf([steps, share])));
    life.values.mockResolvedValue(valuesOf([
      value(1, '2026-03-02', 4000), value(1, '2026-03-30', 6000), value(1, '2026-04-01', 5000), value(20, '2026-03', 300),
    ]));
    renderLife(<LifeAreaPage areaId={1} language="en" t={t} />, '/life/1');

    const monthly = await screen.findByRole('table', { name: 'Steps: sum by month' });
    expect(within(monthly).getByText('Steps: sum by month, March 2026: 10000, rolled up.')).toBeInTheDocument();
    expect(within(monthly).getByText('Steps: sum by month, May 2026: no value to roll up.')).toBeInTheDocument();
    expect(within(monthly).queryByRole('textbox')).not.toBeInTheDocument();
    const yearly = screen.getByRole('table', { name: 'Yearly metrics' });
    expect(within(yearly).getByText('Steps: sum by year, 2026: 15000, rolled up.')).toBeInTheDocument();
    expect(screen.getAllByText('Roll-up (sum) of the values of Steps in each period, worked out from them.').length).toBeGreaterThan(0);

    // Savings of March (another area's) per 1000 steps of March, the steps read bare through their roll-up
    const formula = await screen.findByRole('table', { name: 'Saved per 1000 steps' });
    await waitFor(() => expect(within(formula).getByText('Saved per 1000 steps, March 2026: 30, calculated.')).toBeInTheDocument());
    expect(screen.getByText('Calculated: [Finances › Savings] / [Steps] * 1000')).toBeInTheDocument();
    // The other area's values are read, never shown in this area's grids
    expect(screen.queryByRole('table', { name: /Savings/ })).not.toBeInTheDocument();
    const metrics = screen.getByRole('region', { name: 'Metrics' });
    expect(within(metrics).getByText('Rolls up: sum')).toBeInTheDocument();
  });

  it('shows a log metric’s fed years read-only, and lets a year before the log be typed', async () => {
    life.area.mockResolvedValue(ok(detailOf([spent])));
    life.values.mockResolvedValue(valuesOf([value(2, '2025', 2000.5, true), value(2, '2019', 950)]));
    renderLife(<LifeAreaPage areaId={1} language="en" t={t} />, '/life/1');

    const yearly = await screen.findByRole('table', { name: 'Yearly metrics' });
    expect(within(yearly).getByText('Travels, 2025: 2000.5, added up from the log.')).toBeInTheDocument();
    expect(await screen.findAllByText('From Travels › Trips: sum of Expenses')).toHaveLength(2);
    expect(screen.getAllByText('A period without items in the log takes a value you type.').length).toBeGreaterThan(0);
    expect(within(yearly).getByRole('textbox', { name: 'Travels, 2026' })).toBeInTheDocument();
  });
});

describe('the metric form', () => {
  function renderForm() {
    const onSubmit = vi.fn().mockResolvedValue(null);
    renderLife(
      <LifeMetricForm subAreas={[]} metrics={[steps]} logs={[{ log: trips, label: 'Travels › Trips' }]} language="en" onSubmit={onSubmit} onCancel={vi.fn()} t={t} />,
    );
    return onSubmit;
  }

  it('feeds a metric from a log of any area, counting its items or adding up a number or amount field', async () => {
    const user = userEvent.setup();
    const onSubmit = renderForm();
    await user.type(screen.getByRole('textbox', { name: 'Name' }), 'Travels');
    await user.selectOptions(screen.getByRole('combobox', { name: 'Type' }), 'log');
    await user.selectOptions(screen.getByRole('combobox', { name: 'Tracked' }), 'year');
    expect(screen.getByText('A metric fed by a log adds itself up: the check-in does not ask for it.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Add metric' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Choose the log that feeds this metric.');
    expect(screen.getByRole('combobox', { name: 'Log' })).toHaveFocus();

    await user.selectOptions(screen.getByRole('combobox', { name: 'Log' }), 'Travels › Trips');
    const measure = screen.getByRole('combobox', { name: 'In each period' });
    expect(within(measure).getAllByRole('option').map((option) => option.textContent)).toEqual(['Count the items', 'Add up Expenses']);
    await user.selectOptions(measure, 'Add up Expenses');
    await user.selectOptions(screen.getByRole('combobox', { name: 'Only items where' }), 'Category');
    await user.selectOptions(screen.getByRole('combobox', { name: 'Matches' }), 'Work');
    await user.type(screen.getByRole('textbox', { name: 'Unit' }), '€');
    await user.click(screen.getByRole('button', { name: 'Add metric' }));
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({
      type: 'log', frequency: 'year', unit: '€', logId: 40, logFieldId: 41, logFilterFieldId: 43, logFilterValue: 2, checkIn: false,
    }));
    expect(onSubmit.mock.calls[0]?.[0]).not.toHaveProperty('rollup');
  });

  it('offers a roll-up to a daily or weekly metric holding numbers only', async () => {
    const user = userEvent.setup();
    const onSubmit = renderForm();
    await user.type(screen.getByRole('textbox', { name: 'Name' }), 'Sleep');
    await user.selectOptions(screen.getByRole('combobox', { name: 'Type' }), 'number');
    expect(screen.queryByRole('combobox', { name: 'Roll-up into months and years' })).not.toBeInTheDocument();
    await user.selectOptions(screen.getByRole('combobox', { name: 'Tracked' }), 'week');
    await user.selectOptions(screen.getByRole('combobox', { name: 'Roll-up into months and years' }), 'average');
    await user.click(screen.getByRole('button', { name: 'Add metric' }));
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ frequency: 'week', rollup: 'average' }));

    await user.selectOptions(screen.getByRole('combobox', { name: 'Type' }), 'text');
    expect(screen.queryByRole('combobox', { name: 'Roll-up into months and years' })).not.toBeInTheDocument();
  });

  it('says when no log can feed the metric yet', async () => {
    const user = userEvent.setup();
    renderLife(<LifeMetricForm subAreas={[]} language="en" onSubmit={vi.fn()} onCancel={vi.fn()} t={t} />);
    await user.selectOptions(screen.getByRole('combobox', { name: 'Type' }), 'log');
    expect(screen.getByText('Add a log to one of your areas first: its items will feed this metric.')).toBeInTheDocument();
  });
});

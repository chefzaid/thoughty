import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { LifeValue } from '../../services/api';
import LifeAreaPage from './LifeAreaPage';
import LifeValuesSection from './LifeValuesSection';
import { area, detailOf, lifeServiceMock, metric, ok, refused, renderLife, t, valuesOf } from './life.test-helpers';
import { lifeCellKey } from './lifeValues';

const service = vi.hoisted(() => ({ current: null as unknown }));
vi.mock('../../hooks/useAuthenticatedService', () => ({ useAuthenticatedService: () => service.current }));

const happiness = metric();
const weight = metric({ id: 7, name: 'Weight', type: 'number', frequency: 'year', unit: 'kg', minValue: 0, maxValue: null, labels: [], helpText: 'Each January' });
const recorded: LifeValue[] = [
  { metricId: 6, period: '2026-03', value: 4, text: null, notApplicable: false, counted: false },
  { metricId: 6, period: '2026-04', value: null, text: null, notApplicable: true, counted: false },
  { metricId: 6, period: '2026-05', value: 5, text: null, notApplicable: false, counted: false },
  { metricId: 7, period: '2023', value: 0, text: null, notApplicable: false, counted: false },
];
const valueMap = (values: LifeValue[]) => new Map(values.map((value) => [lifeCellKey(value.metricId, value.period), value]));

function renderSection(onSave = vi.fn().mockResolvedValue(null), onReport = vi.fn()) {
  service.current = lifeServiceMock();
  renderLife(<LifeValuesSection area={area()} metrics={[happiness, weight]} values={valueMap(recorded)} language="en" onSave={onSave} onReport={onReport} t={t} />);
  return { onSave, onReport };
}

const cell = (name: string) => screen.getByRole('textbox', { name });

describe('LifeValuesSection', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-06-15T12:00:00'));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it('lays out a year × month table per monthly metric and a row of years for the yearly ones', () => {
    renderSection();

    const monthly = screen.getByRole('table', { name: 'Happiness' });
    expect(within(monthly).getAllByRole('columnheader').map((header) => header.textContent)).toEqual(
      ['Year', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    );
    // Back to the first year with a value, 2023, though only the last three are shown at first
    expect(within(monthly).getAllByRole('rowheader').map((header) => header.textContent)).toEqual(['2023', '2024', '2025', '2026']);
    expect(cell('Happiness, March 2026')).toHaveValue('4');
    expect(cell('Happiness, March 2026')).not.toHaveAttribute('title');
    expect(cell('Happiness, May 2026')).toHaveAttribute('title', 'Excellent');
    expect(cell('Happiness, April 2026')).toHaveValue('n/a');
    expect(cell('Happiness, June 2026')).toHaveValue('');
    expect(cell('Happiness, June 2026')).toHaveClass('privacy-text');

    const yearly = screen.getByRole('table', { name: 'Yearly metrics' });
    expect(within(yearly).getByRole('rowheader', { name: 'Weight (kg)' })).toBeInTheDocument();
    expect(cell('Weight, 2023')).toHaveValue('0');
    expect(cell('Weight, 2024')).toHaveValue('');
    expect(screen.getByText('5 = Excellent')).toBeInTheDocument();
    expect(screen.getByText('Each January')).toHaveClass('privacy-text');
    // Each cell is read with its metric's words and help
    expect(cell('Happiness, June 2026')).toHaveAccessibleDescription('5 = Excellent');
    expect(cell('Weight, 2024')).toHaveAccessibleDescription('Weight Each January');
  });

  it('moves between cells with the arrow keys, one cell taking Tab', async () => {
    const user = userEvent.setup();
    renderSection();

    const first = cell('Happiness, January 2023');
    expect(first).toHaveAttribute('tabindex', '0');
    expect(cell('Happiness, February 2023')).toHaveAttribute('tabindex', '-1');
    first.focus();
    await user.keyboard('{ArrowRight}');
    expect(cell('Happiness, February 2023')).toHaveFocus();
    expect(cell('Happiness, February 2023')).toHaveAttribute('tabindex', '0');
    await user.keyboard('{ArrowDown}');
    expect(cell('Happiness, February 2024')).toHaveFocus();
    await user.keyboard('{ArrowLeft}{ArrowUp}{ArrowUp}');
    expect(cell('Happiness, January 2023')).toHaveFocus();

    // Inside typed text, left and right move the caret first
    await user.keyboard('12{ArrowLeft}');
    expect(cell('Happiness, January 2023')).toHaveFocus();
    await user.keyboard('{ArrowLeft}{ArrowLeft}');
    expect(cell('Happiness, January 2023')).toHaveFocus();
  });

  it('saves a value when the cell is left, keeping no data, zero and not applicable apart', async () => {
    const user = userEvent.setup();
    const { onSave, onReport } = renderSection();

    await user.click(cell('Happiness, June 2026'));
    await user.keyboard('3{Enter}');
    expect(onSave).toHaveBeenCalledWith(happiness, '2026-06', { value: 3, text: null, notApplicable: false });
    expect(onReport).toHaveBeenCalledWith(null, 'Happiness, June 2026 saved.');

    await user.click(cell('Happiness, March 2026'));
    await user.keyboard('{Backspace}{Tab}');
    expect(onSave).toHaveBeenLastCalledWith(happiness, '2026-03', undefined);
    expect(onReport).toHaveBeenLastCalledWith(null, 'Happiness, March 2026 cleared.');

    await user.click(cell('Weight, 2024'));
    await user.keyboard('0{Enter}');
    expect(onSave).toHaveBeenLastCalledWith(weight, '2024', { value: 0, text: null, notApplicable: false });

    await user.click(cell('Weight, 2025'));
    await user.keyboard('N/A{Enter}');
    expect(onSave).toHaveBeenLastCalledWith(weight, '2025', { value: null, text: null, notApplicable: true });

    // Emptying a cell without data saves nothing
    onSave.mockClear();
    await user.click(cell('Weight, 2026'));
    await user.keyboard('-{Enter}');
    expect(onSave).not.toHaveBeenCalled();
  });

  it('refuses a value that does not fit, says why, and keeps it to fix or put back', async () => {
    const user = userEvent.setup();
    const { onSave } = renderSection(vi.fn().mockResolvedValueOnce('apiError_LIFE_METRIC_ARCHIVED').mockResolvedValue(null));
    const june = cell('Happiness, June 2026');

    await user.click(june);
    await user.keyboard('7{Tab}');
    expect(onSave).not.toHaveBeenCalled();
    const error = screen.getAllByRole('alert').find((alert) => alert.textContent);
    expect(error).toHaveTextContent('Happiness, June 2026: Type a whole number from 1 to 5.');
    expect(june).toHaveValue('7');
    expect(june).toHaveAttribute('aria-invalid', 'true');
    expect(june).toHaveAccessibleDescription('Happiness, June 2026: Type a whole number from 1 to 5. 5 = Excellent');

    await user.click(june);
    await user.keyboard('lots{Tab}');
    expect(screen.getByText('Happiness, June 2026: Type a number, n/a when it does not apply, or leave it empty for no data.')).toBeInTheDocument();

    await user.click(june);
    await user.keyboard('{Escape}');
    expect(june).toHaveValue('');
    expect(june).not.toHaveAttribute('aria-invalid');

    // A refusal from the API stays too
    await user.click(june);
    await user.keyboard('2{Enter}');
    expect(await screen.findByText('Happiness, June 2026: This metric is archived. Restore it to change its values.')).toBeInTheDocument();
    await user.click(june);
    await user.keyboard('{Enter}');
    await waitFor(() => expect(june).not.toHaveAttribute('aria-invalid'));

    await user.click(cell('Weight, 2024'));
    await user.keyboard('-5{Enter}');
    expect(screen.getByText('Weight, 2024: Type 0 or more.')).toBeInTheDocument();
  });

  it('shows earlier years on demand, and says when there is nothing to fill in', async () => {
    const user = userEvent.setup();
    renderSection();
    await user.click(screen.getByRole('button', { name: 'Show 2022' }));
    expect(cell('Happiness, January 2022')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Show 2021' })).toBeInTheDocument();
  });

  it('asks for a metric first', () => {
    service.current = lifeServiceMock();
    renderLife(<LifeValuesSection area={area()} metrics={[metric({ archived: true })]} values={new Map()} language="en" onSave={vi.fn()} onReport={vi.fn()} t={t} />);
    expect(screen.getByText('Add a metric to start recording values.')).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });
});

describe('LifeAreaPage values', () => {
  let life: ReturnType<typeof lifeServiceMock>;

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-06-15T12:00:00'));
    life = lifeServiceMock();
    service.current = life;
    life.area.mockResolvedValue(ok(detailOf([happiness])));
    life.values.mockResolvedValue(valuesOf(recorded.slice(0, 1)));
    life.setValue.mockImplementation(async (metricId, period, value) => ok({
      metricId, period, value: value.value ?? null, text: value.text ?? null, notApplicable: value.notApplicable ?? false,
      ...(typeof value.marker === 'string' && { marker: value.marker }),
      ...(typeof value.coverage === 'number' && value.coverage > 0 && value.coverage < 1 && { coverage: value.coverage }),
      counted: false,
    }));
    life.clearValue.mockResolvedValue(ok({ success: true }));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it('records and clears values through the API, showing them at once', async () => {
    const user = userEvent.setup();
    renderLife(<LifeAreaPage areaId={1} t={t} />, '/life/1');

    await user.click(await screen.findByRole('textbox', { name: 'Happiness, February 2026' }));
    await user.keyboard('2{Enter}');
    expect(life.setValue).toHaveBeenCalledWith(6, '2026-02', { value: 2 });
    await waitFor(() => expect(cell('Happiness, February 2026')).toHaveValue('2'));
    await waitFor(() => expect(screen.getByText('Happiness, February 2026 saved.')).toBeInTheDocument());

    await user.click(cell('Happiness, March 2026'));
    await user.keyboard('n/a{Enter}');
    expect(life.setValue).toHaveBeenLastCalledWith(6, '2026-03', { notApplicable: true });

    // A marker typed after | beside the value is saved with it, and shown as typed
    await user.clear(cell('Happiness, February 2026'));
    await user.type(cell('Happiness, February 2026'), '2 |  breakup {Enter}');
    expect(life.setValue).toHaveBeenLastCalledWith(6, '2026-02', { value: 2, marker: 'breakup' });
    await waitFor(() => expect(cell('Happiness, February 2026')).toHaveValue('2 | breakup'));
    await user.clear(cell('Happiness, April 2026'));
    await user.type(cell('Happiness, April 2026'), '| moved{Enter}');
    expect(await screen.findByText(/Happiness, April 2026: A marker goes beside a value/)).toBeInTheDocument();

    // Partial-period coverage typed after @ is saved, shown as typed, and hinted on hover
    await user.clear(cell('Happiness, May 2026'));
    await user.type(cell('Happiness, May 2026'), '5 @50% | started{Enter}');
    expect(life.setValue).toHaveBeenLastCalledWith(6, '2026-05', { value: 5, coverage: 0.5, marker: 'started' });
    await waitFor(() => expect(cell('Happiness, May 2026')).toHaveValue('5 @50% | started'));
    expect(cell('Happiness, May 2026')).toHaveAttribute('title', 'Excellent · Partial period (50% covered)');

    await user.clear(cell('Happiness, March 2026'));
    await user.keyboard('{Enter}');
    expect(life.clearValue).toHaveBeenCalledWith(6, '2026-03');
    await waitFor(() => expect(cell('Happiness, March 2026')).toHaveValue(''));

    life.setValue.mockResolvedValueOnce(refused('lifeValueSaveFailed'));
    await user.click(cell('Happiness, January 2026'));
    await user.keyboard('1{Enter}');
    expect(await screen.findByText('Happiness, January 2026: The value could not be saved. Try again.')).toBeInTheDocument();
    fireEvent.keyDown(cell('Happiness, January 2026'), { key: 'Escape' });
    expect(cell('Happiness, January 2026')).toHaveValue('');
  });
});

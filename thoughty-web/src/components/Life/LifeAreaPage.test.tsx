import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { QuietModeOn } from '../../test/quietMode';
import LifeAreaPage from './LifeAreaPage';
import { detailOf, lifeServiceMock, metric, ok, refused, renderLife, subArea, t, valuesOf } from './life.test-helpers';

const service = vi.hoisted(() => ({ current: null as unknown }));
vi.mock('../../hooks/useAuthenticatedService', () => ({ useAuthenticatedService: () => service.current }));
const navigate = vi.hoisted(() => vi.fn());
vi.mock('react-router-dom', async (importOriginal) => ({ ...await importOriginal<typeof import('react-router-dom')>(), useNavigate: () => navigate }));

const happiness = metric({ valueCount: 2, subAreaId: 3, helpText: '5 = a great month' });
const sleep = metric({ id: 7, name: 'Sleep hours', type: 'number', frequency: 'year', unit: 'h', minValue: 0, maxValue: 24, labels: [], position: 1 });
const stress = metric({ id: 8, name: 'Stress', archived: true, position: 2, valueCount: 4 });
let life: ReturnType<typeof lifeServiceMock>;

/** The error line of the metric form open under this title. */
const formAlert = (title: string) => within(screen.getByRole('group', { name: title })).getByRole('alert');

describe('LifeAreaPage', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-06-15T12:00:00'));
    life = lifeServiceMock();
    service.current = life;
    life.area.mockResolvedValue(ok(detailOf([happiness, sleep, stress], [subArea()])));
    life.values.mockResolvedValue(valuesOf([]));
    life.createMetric.mockImplementation(async (_areaId, draft) => ok(metric({ id: 9, ...draft })));
    life.updateMetric.mockImplementation(async (id, changes) => ok(metric({ id, ...changes })));
    life.reorderMetrics.mockResolvedValue(ok(detailOf([])));
    life.deleteMetric.mockResolvedValue(ok({ success: true }));
    life.createSubArea.mockImplementation(async (areaId, name) => ok(subArea({ id: 4, areaId, name })));
    life.updateSubArea.mockImplementation(async (id, name) => ok(subArea({ id, name })));
    life.deleteSubArea.mockResolvedValue(ok({ success: true }));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it('shows the area with its metrics by sub-area, the archived ones apart, and leads back to every area', async () => {
    renderLife(<LifeAreaPage areaId={1} t={t} />, '/life/1');

    expect(await screen.findByRole('heading', { level: 1, name: /Health/ })).toBeInTheDocument();
    expect(screen.getByText('Body and mind')).toHaveClass('privacy-text');
    const metrics = screen.getByRole('region', { name: 'Metrics' });
    expect(within(metrics).getByRole('heading', { name: 'No sub-area' })).toBeInTheDocument();
    expect(within(metrics).getByRole('heading', { name: 'Sleep' })).toBeInTheDocument();
    expect(within(metrics).getAllByText('Rating 1–5 · Monthly · Higher is better')).toHaveLength(2);
    expect(within(metrics).getByText('Number · h · 0–24 · Yearly · Higher is better')).toBeInTheDocument();
    expect(within(metrics).getAllByText('5 = a great month')[0]).toHaveClass('privacy-text');
    expect(within(metrics).getByText('2 values recorded')).toBeInTheDocument();
    expect(within(metrics).getByRole('heading', { name: 'Archived metrics' })).toBeInTheDocument();
    expect(within(metrics).queryByRole('button', { name: 'Edit Stress' })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'All areas' }));
    expect(navigate).toHaveBeenCalledWith('/life');
  });

  it('hides the value counts in quiet mode', async () => {
    renderLife(<QuietModeOn><LifeAreaPage areaId={1} t={t} /></QuietModeOn>, '/life/1');
    await screen.findByRole('region', { name: 'Metrics' });
    expect(screen.queryByText('2 values recorded')).not.toBeInTheDocument();
  });

  it('adds a rating with its scale and labels, and a number with its unit and range', async () => {
    const user = userEvent.setup();
    renderLife(<LifeAreaPage areaId={1} t={t} />, '/life/1');

    await user.click(await screen.findByRole('button', { name: 'Add a metric' }));
    await user.click(screen.getByRole('button', { name: 'Add metric' }));
    expect(formAlert('Add a metric')).toHaveTextContent('Give the metric a name.');
    await user.type(screen.getByRole('textbox', { name: 'Name' }), 'Energy');
    await user.selectOptions(screen.getByLabelText('Sub-area'), 'Sleep');
    await user.clear(screen.getByLabelText('Highest score'));
    await user.type(screen.getByLabelText('Highest score'), '3');
    expect(screen.queryByLabelText('Label for 5')).not.toBeInTheDocument();
    await user.type(screen.getByLabelText('Label for 3'), 'High');
    await user.selectOptions(screen.getByLabelText('Weight in the area’s score'), '2');
    await user.click(screen.getByRole('button', { name: 'Add metric' }));
    expect(life.createMetric).toHaveBeenCalledWith(1, {
      name: 'Energy', type: 'rating', frequency: 'month', subAreaId: 3, direction: 'higher', helpText: null,
      minValue: 1, maxValue: 3, step: null, unit: null, labels: [{ value: 3, label: 'High' }], scaleId: null, startsOn: null, endsOn: null, eraId: null, checkIn: true,
      target: null, habit: false, plannedDays: [], scoreWeight: 2,
    });

    await user.click(await screen.findByRole('button', { name: 'Add a metric' }));
    await user.type(screen.getByRole('textbox', { name: 'Name' }), 'Weight');
    await user.selectOptions(screen.getByLabelText('Type'), 'number');
    await user.selectOptions(screen.getByLabelText('Tracked'), 'year');
    await user.selectOptions(screen.getByLabelText('Better when'), 'lower');
    await user.type(screen.getByLabelText('Unit'), 'kg');
    await user.type(screen.getByLabelText('Lowest allowed (optional)'), '90');
    await user.type(screen.getByLabelText('Highest allowed (optional)'), '40');
    await user.click(screen.getByRole('button', { name: 'Add metric' }));
    expect(formAlert('Add a metric')).toHaveTextContent('Use numbers, with the lowest not above the highest.');
    expect(screen.getByLabelText('Lowest allowed (optional)')).toHaveFocus();
    await user.clear(screen.getByLabelText('Lowest allowed (optional)'));
    await user.type(screen.getByLabelText('Help text (optional)'), 'Morning, before breakfast');
    // A yearly weight is not worth asking for in each check-in
    await user.click(screen.getByRole('checkbox', { name: 'Ask for it in the check-in' }));
    // Without both ends of its range a number has no score, so no weight is asked for
    expect(screen.queryByLabelText('Weight in the area’s score')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Add metric' }));
    expect(life.createMetric).toHaveBeenLastCalledWith(1, {
      name: 'Weight', type: 'number', frequency: 'year', subAreaId: null, direction: 'lower', helpText: 'Morning, before breakfast',
      minValue: null, maxValue: 40, unit: 'kg', labels: [], scaleId: null, startsOn: null, endsOn: null, eraId: null, checkIn: false,
      target: null, habit: false, plannedDays: [], scoreWeight: 1,
    });
  });

  it('asks for a valid scale, and offers labels only on short scales', async () => {
    const user = userEvent.setup();
    renderLife(<LifeAreaPage areaId={1} t={t} />, '/life/1');
    await user.click(await screen.findByRole('button', { name: 'Add a metric' }));
    await user.type(screen.getByRole('textbox', { name: 'Name' }), 'Score');
    await user.clear(screen.getByLabelText('Highest score'));
    await user.type(screen.getByLabelText('Highest score'), '100');
    expect(screen.getByText('Labels can be given on scales of up to 11 scores.')).toBeInTheDocument();
    await user.clear(screen.getByLabelText('Highest score'));
    await user.click(screen.getByRole('button', { name: 'Add metric' }));
    expect(formAlert('Add a metric')).toHaveTextContent('Use whole numbers');
    expect(screen.getByLabelText('Lowest score')).toHaveFocus();
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByLabelText('Lowest score')).not.toBeInTheDocument();
  });

  it('edits a metric with values, keeping its type and frequency, and shows a refusal', async () => {
    const user = userEvent.setup();
    life.updateMetric.mockResolvedValueOnce(refused('apiError_LIFE_METRIC_VALUES_OUT_OF_RANGE'));
    renderLife(<LifeAreaPage areaId={1} t={t} />, '/life/1');

    await user.click(await screen.findByRole('button', { name: 'Edit Happiness' }));
    expect(screen.getByLabelText('Type')).toBeDisabled();
    expect(screen.getByLabelText('Tracked')).toBeDisabled();
    expect(screen.getByLabelText('Label for 5')).toHaveValue('Excellent');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(formAlert('Edit Happiness')).toHaveTextContent('Some values already recorded fall outside this scale or range, or use an option you removed.'));
    await user.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(screen.getByText('Happiness saved.')).toBeInTheDocument());
  });

  it('archives, restores, moves and deletes metrics', async () => {
    const user = userEvent.setup();
    life.area.mockResolvedValue(ok(detailOf([metric(), sleep, stress])));
    renderLife(<LifeAreaPage areaId={1} t={t} />, '/life/1');

    await user.click(await screen.findByRole('button', { name: 'Archive Happiness' }));
    expect(life.updateMetric).toHaveBeenCalledWith(6, { archived: true });
    await user.click(screen.getByRole('button', { name: 'Restore Stress' }));
    expect(life.updateMetric).toHaveBeenLastCalledWith(8, { archived: false });

    fireEvent.keyDown(screen.getByRole('button', { name: 'Move Happiness' }), { key: 'ArrowDown' });
    expect(life.reorderMetrics).toHaveBeenCalledWith(1, [7, 6, 8]);

    await user.click(screen.getByRole('button', { name: 'Delete Stress' }));
    const dialog = screen.getByRole('alertdialog', { name: 'Delete Stress?' });
    expect(dialog).toHaveTextContent('every value recorded for it');
    await user.click(within(dialog).getByRole('button', { name: 'Delete' }));
    expect(life.deleteMetric).toHaveBeenCalledWith(8);

    await user.click(screen.getByRole('button', { name: 'Delete Happiness' }));
    expect(screen.getByRole('alertdialog', { name: 'Delete Happiness?' })).toHaveTextContent('The metric is deleted for good.');
  });

  it('adds, renames and deletes sub-areas', async () => {
    const user = userEvent.setup();
    renderLife(<LifeAreaPage areaId={1} t={t} />, '/life/1');
    const section = await screen.findByRole('region', { name: 'Sub-areas' });

    await user.click(within(section).getByRole('button', { name: 'Add sub-area' }));
    expect(within(section).getByText('Give the sub-area a name.')).toBeInTheDocument();
    await user.type(within(section).getByLabelText('Sub-area name'), 'Food');
    await user.click(within(section).getByRole('button', { name: 'Add sub-area' }));
    expect(life.createSubArea).toHaveBeenCalledWith(1, 'Food');
    await waitFor(() => expect(within(section).getByLabelText('Sub-area name')).toHaveValue(''));

    await user.click(within(section).getByRole('button', { name: 'Rename Sleep' }));
    const rename = within(section).getAllByLabelText('Sub-area name')[0]!;
    await user.clear(rename);
    await user.type(rename, 'Rest');
    await user.click(within(section).getByRole('button', { name: 'Save' }));
    expect(life.updateSubArea).toHaveBeenCalledWith(3, 'Rest');

    await user.click(await within(section).findByRole('button', { name: 'Delete Sleep' }));
    await user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Delete' }));
    expect(life.deleteSubArea).toHaveBeenCalledWith(3);
  });

  it('says when the area is gone or cannot be read', async () => {
    life.area.mockResolvedValueOnce(refused('apiError_LIFE_AREA_NOT_FOUND'));
    const { unmount } = renderLife(<LifeAreaPage areaId={1} t={t} />, '/life/1');
    expect(await screen.findByText('This area does not exist, or it was deleted.')).toBeInTheDocument();
    unmount();

    life.area.mockResolvedValueOnce(refused('lifeLoadFailed'));
    life.values.mockResolvedValueOnce(refused('lifeLoadFailed'));
    renderLife(<LifeAreaPage areaId={1} t={t} />, '/life/1');
    await userEvent.click(await screen.findByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('heading', { level: 1, name: /Health/ })).toBeInTheDocument();
    expect(screen.getByText('Life tracking could not be loaded.')).toBeInTheDocument();
  });
});

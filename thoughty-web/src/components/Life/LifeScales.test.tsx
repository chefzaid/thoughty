import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import LifeOverviewPage from './LifeOverviewPage';
import { area, lifeServiceMock, ok, refused, renderLife, t } from './life.test-helpers';

const service = vi.hoisted(() => ({ current: null as unknown }));
vi.mock('../../hooks/useAuthenticatedService', () => ({ useAuthenticatedService: () => service.current }));

const quality = { id: 2, name: 'Quality', minValue: 1, maxValue: 5, labels: [{ value: 1, label: 'Abysmal' }, { value: 5, label: 'Excellent' }], metricCount: 3 };
let life: ReturnType<typeof lifeServiceMock>;

describe('LifeScales', () => {
  beforeEach(() => {
    life = lifeServiceMock();
    service.current = life;
    life.areas.mockResolvedValue(ok({ areas: [area({ startsOn: '2019-03-01', endsOn: '2021-08-31' })], limit: 50 }));
    life.scales.mockResolvedValue(ok({ scales: [quality], limit: 50 }));
    life.createScale.mockImplementation(async (draft) => ok({ id: 3, metricCount: 0, ...draft }));
    life.updateScale.mockImplementation(async (id, changes) => ok({ ...quality, id, ...changes }));
    life.deleteScale.mockResolvedValue(ok({ success: true }));
  });

  afterEach(() => vi.clearAllMocks());

  it('lists the presets with their range, words and the metrics that follow them, beside the area’s dates', async () => {
    renderLife(<LifeOverviewPage t={t} />);

    const scales = await screen.findByRole('region', { name: 'Scales' });
    expect(within(scales).getByText('Quality')).toBeInTheDocument();
    expect(within(scales).getByText('1 to 5 · 1 Abysmal · 5 Excellent')).toBeInTheDocument();
    expect(within(scales).getByText('Followed by 3 metrics')).toBeInTheDocument();
    expect(screen.getByText('Tracked from March 1, 2019 to August 31, 2021')).toBeInTheDocument();
  });

  it('adds a scale with a word for each value, asking for a name and a valid scale first', async () => {
    const user = userEvent.setup();
    renderLife(<LifeOverviewPage t={t} />);

    await user.click(await screen.findByRole('button', { name: 'Add a scale' }));
    const form = screen.getByRole('group', { name: 'Add a scale' });
    await user.click(within(form).getByRole('button', { name: 'Add scale' }));
    expect(within(form).getByRole('alert')).toHaveTextContent('Give the scale a name.');
    expect(within(form).getByRole('textbox', { name: 'Name' })).toHaveFocus();
    await user.type(within(form).getByRole('textbox', { name: 'Name' }), 'Stress');
    await user.clear(within(form).getByLabelText('Highest score'));
    await user.click(within(form).getByRole('button', { name: 'Add scale' }));
    expect(within(form).getByRole('alert')).toHaveTextContent('Use whole numbers, the lowest below the highest, at most 100 apart.');
    expect(within(form).getByLabelText('Lowest score')).toHaveFocus();
    await user.type(within(form).getByLabelText('Highest score'), '3');
    await user.type(within(form).getByLabelText('Label for 3'), 'Tense');
    await user.click(within(form).getByRole('button', { name: 'Add scale' }));

    expect(life.createScale).toHaveBeenCalledWith({ name: 'Stress', minValue: 1, maxValue: 3, labels: [{ value: 3, label: 'Tense' }] });
    expect(await screen.findByText('Added the Stress scale.')).toBeInTheDocument();
  });

  it('edits a preset with its ratings, says why when refused, and deletes it after asking', async () => {
    const user = userEvent.setup();
    life.updateScale.mockResolvedValueOnce(refused('apiError_LIFE_METRIC_VALUES_OUT_OF_RANGE'));
    renderLife(<LifeOverviewPage t={t} />);

    await user.click(await screen.findByRole('button', { name: 'Edit Quality' }));
    const form = screen.getByRole('group', { name: 'Edit Quality' });
    expect(within(form).getByLabelText('Label for 5')).toHaveValue('Excellent');
    await user.clear(within(form).getByLabelText('Highest score'));
    await user.type(within(form).getByLabelText('Highest score'), '4');
    await user.click(within(form).getByRole('button', { name: 'Save' }));
    expect(await within(form).findByRole('alert')).toHaveTextContent('Some values already recorded fall outside this scale or range');
    await user.click(within(form).getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('Saved the Quality scale and the ratings that follow it.')).toBeInTheDocument();
    expect(life.updateScale).toHaveBeenLastCalledWith(2, { name: 'Quality', minValue: 1, maxValue: 4, labels: [{ value: 1, label: 'Abysmal' }] });

    await user.click(screen.getByRole('button', { name: 'Delete Quality' }));
    expect(screen.getByText('The ratings that follow it keep its scale and words as their own.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(life.deleteScale).toHaveBeenCalledWith(2));
    expect(await screen.findByText('Deleted the Quality scale.')).toBeInTheDocument();
  });

  it('says when the writer has as many scales as they can have', async () => {
    life.scales.mockResolvedValue(ok({ scales: [quality], limit: 1 }));
    renderLife(<LifeOverviewPage t={t} />);
    expect(await screen.findByText('You have 1 scales, the most you can have.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add a scale' })).not.toBeInTheDocument();
  });
});

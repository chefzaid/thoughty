import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { LifeGoal, LifeLog, LifeValue } from '../../services/api';
import { QuietModeOn } from '../../test/quietMode';
import LifeGoalsPage from './LifeGoalsPage';
import { area, lifeServiceMock, metric, ok, refused, renderLife, t } from './life.test-helpers';

const service = vi.hoisted(() => ({ current: null as unknown }));
vi.mock('../../hooks/useAuthenticatedService', () => ({ useAuthenticatedService: () => service.current }));
vi.mock('../../utils/timeZone', async (importOriginal) => ({ ...await importOriginal<typeof import('../../utils/timeZone')>(), writersTimeZone: () => 'Europe/Paris' }));

const happiness = metric({ id: 6, name: 'Happiness', target: 4 });
const lifting = metric({ id: 9, areaId: 2, name: 'Lifting days', type: 'number', minValue: 0, maxValue: 31, labels: [], plannedDays: [1, 3, 5] });
const stretched = metric({ id: 3, areaId: 2, name: 'Stretched', type: 'boolean', frequency: 'day', minValue: 0, maxValue: 1, labels: [], habit: true, plannedDays: [1, 6] });
const books: LifeLog = {
  id: 4, areaId: 1, name: 'Books', icon: '📚', position: 0, archived: false, itemCount: 3,
  fields: [{ id: 5, logId: 4, name: 'Pages', type: 'number', minValue: null, maxValue: null, unit: null, labels: [], position: 0 }],
} as LifeLog;
const goal = (changes: Partial<LifeGoal>): LifeGoal => ({
  id: 1, name: null, metricId: 6, logId: null, logFieldId: null, measure: 'average', comparison: 'at_least', target: 4, span: 'year', startsOn: null, endsOn: null, ...changes,
});
const value = (metricId: number, period: string, number: number): LifeValue => ({ metricId, period, value: number, text: null, notApplicable: false, counted: false });
let life: ReturnType<typeof lifeServiceMock>;

describe('LifeGoalsPage', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-06T12:00:00'));
    life = lifeServiceMock();
    service.current = life;
    life.areas.mockResolvedValue(ok({ areas: [area({ id: 1, name: 'Life' }), area({ id: 2, name: 'Health', icon: '🏃' })], limit: 50 }));
    life.inputs.mockResolvedValue(ok({ metrics: [happiness, lifting, stretched], logs: [books] }));
    life.values.mockImplementation(async (areaId: number) => ok({
      values: areaId === 1
        ? ['01', '02', '03'].map((month) => value(6, `2026-${month}`, 3))
        : [value(9, '2026-11', 12), value(3, '2026-12-04', 1), value(3, '2026-12-05', 1), value(3, '2026-11-30', 1)],
    }));
    life.items.mockResolvedValue(ok({ items: [{ id: 1, logId: 4, title: 'Dune', status: 'done', occurredOn: '2026-02-01', endedOn: null, values: [], noteCount: 0 }] }));
    life.goals.mockResolvedValue(ok({ goals: [goal({}), goal({ id: 2, name: 'Read more', metricId: null, logId: 4, measure: 'count', target: 20 })], limit: 50 }));
  });

  afterEach(() => vi.useRealTimers());

  it('shows each goal with its progress and a gentle word on the pace, its habits and the week program', async () => {
    renderLife(<LifeGoalsPage t={t} />, '/life/goals');

    expect(await screen.findByRole('heading', { level: 1, name: 'Goals and habits' })).toBeInTheDocument();
    const average = await screen.findByRole('article', { name: 'Life › Happiness' });
    expect(average).toHaveTextContent('Average: at least 4, this year');
    expect(await within(average).findByText('Average so far: 3')).toBeInTheDocument();
    expect(within(average).getByText('Behind the pace for now')).toBeInTheDocument();
    expect(within(average).getByText('Below the target so far, with time to come back to it.')).toBeInTheDocument();
    const read = screen.getByRole('article', { name: 'Read more' });
    expect(read).toHaveTextContent('Life › Books · Items done: at least 20, this year');
    expect(within(read).getByRole('progressbar', { name: 'Read more: 1 of 20' })).toHaveAttribute('value', '1');
    expect(within(read).getByText(/About 19 by now would keep it on track/)).toBeInTheDocument();

    const habits = screen.getByRole('region', { name: 'Habits' });
    expect(within(habits).getByText('2 days in a row')).toBeInTheDocument();
    expect(within(habits).getByText('Today is still open.')).toBeInTheDocument();
    expect(within(habits).getByRole('button', { name: 'Stretched: Done today' })).toHaveAttribute('aria-pressed', 'false');

    const program = screen.getByRole('region', { name: 'Week program' });
    expect(within(program).getByRole('row', { name: 'Monday Lifting days, Stretched' })).toBeInTheDocument();
    expect(within(program).getByRole('row', { name: 'Tuesday Nothing planned' })).toBeInTheDocument();
    expect(within(program).getByText('November 30, 2026: done')).toBeInTheDocument();
    expect(within(program).getByText('December 5, 2026: done')).toBeInTheDocument();
    expect(within(program).getByText('December 4, 2026: done, not planned')).toBeInTheDocument();
    const counted = within(program).getByRole('table', { name: 'Planned and done · Lifting days' });
    expect(within(counted).getByText('12 of 13')).toBeInTheDocument();
  });

  it('checks a habit off and takes the check back', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    life.setValue.mockResolvedValue(ok(value(3, '2026-12-06', 1)));
    life.clearValue.mockResolvedValue(ok({ success: true }));
    renderLife(<LifeGoalsPage t={t} />, '/life/goals');

    const check = await screen.findByRole('button', { name: 'Stretched: Done today' });
    await user.click(check);
    await waitFor(() => expect(life.setValue).toHaveBeenCalledWith(3, '2026-12-06', { value: 1 }));
    expect(await screen.findByText('3 days in a row')).toBeInTheDocument();
    expect(screen.getByRole('status', { name: '' })).toHaveTextContent('Checked off: Stretched.');
    await user.click(screen.getByRole('button', { name: 'Stretched: Done today' }));
    await waitFor(() => expect(life.clearValue).toHaveBeenCalledWith(3, '2026-12-06'));
  });

  it('sets a goal on a log’s field, changes one and lets one go, saying why one is refused', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    life.createGoal.mockResolvedValueOnce(refused('apiError_LIFE_GOAL_INVALID')).mockResolvedValue(ok(goal({ id: 3 })));
    life.updateGoal.mockResolvedValue(ok(goal({ target: 3 })));
    life.deleteGoal.mockResolvedValue(ok({ success: true }));
    renderLife(<LifeGoalsPage t={t} />, '/life/goals');

    await user.click(await screen.findByRole('button', { name: 'Set a goal' }));
    const form = screen.getByRole('group', { name: 'Set a goal' });
    await user.click(within(form).getByRole('button', { name: 'Set a goal' }));
    expect(within(form).getByRole('alert')).toHaveTextContent('Choose a metric or a log.');
    await user.selectOptions(within(form).getByRole('combobox', { name: 'What it measures' }), 'log:4');
    await user.selectOptions(within(form).getByRole('combobox', { name: 'Measure' }), 'total');
    await user.click(within(form).getByRole('button', { name: 'Set a goal' }));
    expect(within(form).getByRole('alert')).toHaveTextContent('Choose a number, amount or rating field of the log.');
    await user.selectOptions(within(form).getByRole('combobox', { name: 'Field' }), '5');
    await user.type(within(form).getByRole('textbox', { name: 'Target' }), '5000');
    await user.selectOptions(within(form).getByRole('combobox', { name: 'Over' }), 'dates');
    await user.type(within(form).getByLabelText('From'), '2026-01-01');
    await user.type(within(form).getByLabelText('To'), '2026-06-30');
    await user.click(within(form).getByRole('button', { name: 'Set a goal' }));
    expect(await within(form).findByRole('alert')).toHaveTextContent('This goal cannot be measured');
    await user.click(within(form).getByRole('button', { name: 'Set a goal' }));
    await waitFor(() => expect(life.createGoal).toHaveBeenLastCalledWith({
      name: null, metricId: null, logId: 4, logFieldId: 5, measure: 'total', comparison: 'at_least', target: 5000, span: 'dates', startsOn: '2026-01-01', endsOn: '2026-06-30',
    }));

    await user.click(await screen.findByRole('button', { name: 'Change Life › Happiness' }));
    const target = screen.getByRole('textbox', { name: 'Target' });
    await user.clear(target);
    await user.type(target, '3,5');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(life.updateGoal).toHaveBeenCalledWith(1, expect.objectContaining({ metricId: 6, target: 3.5, span: 'year', startsOn: null })));

    await user.click(await screen.findByRole('button', { name: 'Let Read more go' }));
    const dialog = screen.getByRole('alertdialog', { name: 'Let this goal go?' });
    expect(dialog).toHaveTextContent('Read more · What it measures stays as it is.');
    await user.click(within(dialog).getByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(life.deleteGoal).toHaveBeenCalledWith(2));
  });

  it('leaves the numbers and the streaks out in quiet mode, and keeps the check-offs', async () => {
    life.inputs.mockResolvedValue(ok({ metrics: [happiness, stretched], logs: [] }));
    life.goals.mockResolvedValue(ok({ goals: [goal({})], limit: 50 }));
    renderLife(<QuietModeOn><LifeGoalsPage t={t} /></QuietModeOn>, '/life/goals');

    const average = await screen.findByRole('article', { name: 'Life › Happiness' });
    expect(await within(average).findByText('Behind the pace for now')).toBeInTheDocument();
    expect(within(average).queryByText(/Average so far/)).not.toBeInTheDocument();
    expect(screen.queryByText(/in a row/)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Stretched: Done today' })).toBeInTheDocument();
  });

  it('says when there is no goal, habit or program yet', async () => {
    life.inputs.mockResolvedValue(ok({ metrics: [happiness], logs: [] }));
    life.goals.mockResolvedValue(ok({ goals: [], limit: 1 }));
    renderLife(<LifeGoalsPage t={t} />, '/life/goals');

    expect(await screen.findByText(/No goal yet/)).toBeInTheDocument();
    expect(screen.getByText(/No habit yet/)).toBeInTheDocument();
    expect(screen.getByText(/No program yet/)).toBeInTheDocument();
  });
});

import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { LifeDashboard, LifeLog, LifeValue, LifeWidget } from '../../services/api';
import { QuietModeOn } from '../../test/quietMode';
import LifeDashboardPage from './LifeDashboardPage';
import { area, lifeServiceMock, metric, ok, renderLife, t } from './life.test-helpers';

const service = vi.hoisted(() => ({ current: null as unknown }));
const authFetch = vi.hoisted(() => vi.fn());
vi.mock('../../hooks/useAuthenticatedService', () => ({ useAuthenticatedService: () => service.current }));
vi.mock('../../contexts/AuthContext', () => ({ useAuth: () => ({ authFetch }) }));
vi.mock('../../utils/timeZone', async (importOriginal) => ({ ...await importOriginal<typeof import('../../utils/timeZone')>(), writersTimeZone: () => 'Europe/Paris' }));

const value = (metricId: number, period: string, number: number): LifeValue => ({ metricId, period, value: number, text: null, notApplicable: false, counted: false });
const widget = (id: number, kind: LifeWidget['kind'], changes: Partial<LifeWidget> = {}): LifeWidget => ({
  id, dashboardId: 1, kind, metricId: null, logId: null, chart: null, span: null, position: id, ...changes,
});
const books = { id: 4, areaId: 1, name: 'Books', icon: '📚', position: 0, archived: false, itemCount: 2, fields: [] } as unknown as LifeLog;
const happiness = metric({ id: 1, areaId: 1, name: 'Happiness', labels: [] });
const savings = metric({ id: 2, areaId: 2, name: 'Net worth', type: 'number', frequency: 'year', minValue: null, maxValue: null, unit: '€', labels: [] });
const stretched = metric({ id: 3, areaId: 1, name: 'Stretched', type: 'boolean', frequency: 'day', minValue: 0, maxValue: 1, labels: [], habit: true });
const overview: LifeDashboard = {
  id: 1,
  name: 'Overview',
  position: 0,
  widgets: [
    widget(1, 'metric', { metricId: 1, chart: 'line' }),
    widget(2, 'latest', { metricId: 2 }),
    widget(3, 'scores', { chart: 'heatmap', span: 'month' }),
    widget(4, 'wheel', { span: 'year' }),
    widget(5, 'log', { logId: 4 }),
    widget(6, 'goals'),
    widget(7, 'habits'),
    widget(8, 'activity'),
    widget(9, 'moods'),
    widget(11, 'tags'),
  ],
};
const money: LifeDashboard = { id: 2, name: 'Money', position: 1, widgets: [widget(10, 'latest', { dashboardId: 2, metricId: 2 })] };
const stats = {
  thoughtsPerMonth: { '2026-11': 4, '2026-12': 2 },
  moods: { months: [{ month: '2026-11', average: 3.8, entries: 4 }] },
  tagsPerMonth: { '2025-10': { old: 9 }, '2026-11': { family: 3, sea: 1 }, '2026-12': { family: 1, work: 2 } },
};
let life: ReturnType<typeof lifeServiceMock>;

describe('LifeDashboardPage', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-06T12:00:00'));
    life = lifeServiceMock();
    service.current = life;
    authFetch.mockResolvedValue(new Response(JSON.stringify(stats), { status: 200, headers: { 'Content-Type': 'application/json' } }));
    life.areas.mockResolvedValue(ok({ areas: [area({ id: 1, name: 'Life' }), area({ id: 2, name: 'Assets' }), area({ id: 3, name: 'Work' }), area({ id: 5, name: 'Health' })], limit: 50 }));
    life.inputs.mockResolvedValue(ok({
      metrics: [happiness, savings, stretched, metric({ id: 6, areaId: 3, name: 'Focus' }), metric({ id: 7, areaId: 5, name: 'Energy' })],
      logs: [books],
    }));
    life.values.mockImplementation(async (areaId: number) => ok({
      values: {
        1: [value(1, '2026-10', 3), value(1, '2026-11', 5), value(3, '2026-12-04', 1), value(3, '2026-12-05', 1)],
        2: [value(2, '2025', 100000), value(2, '2026', 112300)],
        3: [value(6, '2026-11', 4)],
        5: [value(7, '2025-11', 2), value(7, '2026-11', 2)],
      }[areaId] ?? [],
    }));
    life.items.mockResolvedValue(ok({
      items: [
        { id: 1, logId: 4, title: 'Dune', status: 'done', occurredOn: '2026-02-01', endedOn: '2026-03-01', values: [], noteCount: 0 },
        { id: 2, logId: 4, title: 'Wished', status: 'wishlist', occurredOn: null, endedOn: null, values: [], noteCount: 0 },
      ],
    }));
    life.dashboards.mockResolvedValue(ok({ dashboards: [overview, money], limit: 10, widgetLimit: 20 }));
  });

  afterEach(() => vi.useRealTimers());

  it('shows every kind of widget, each named by its title and worked out from the values', async () => {
    renderLife(<LifeDashboardPage t={t} />, '/life/dashboard');

    expect(await screen.findByRole('heading', { level: 1, name: 'Dashboards' })).toBeInTheDocument();
    expect(await screen.findByRole('tab', { name: 'Overview' })).toHaveAttribute('aria-selected', 'true');
    expect(await screen.findByRole('img', { name: 'Happiness' })).toBeInTheDocument();
    const latest = screen.getByRole('region', { name: 'Net worth' });
    expect(await within(latest).findByText('112,300 €')).toBeInTheDocument();
    expect(within(latest).getByText('+12,300 € since 2025')).toBeInTheDocument();
    expect(within(latest).getByRole('link', { name: 'Open Assets' })).toHaveAttribute('href', '/life/2');
    expect(await screen.findByRole('table', { name: 'Scores month by month' })).toHaveTextContent('Work');
    expect(screen.getByRole('img', { name: 'Wheel of life' })).toHaveAccessibleDescription(/^2026: Life 8\.8 out of 10, Work 7\.5 out of 10, Health 2\.5 out of 10\. 2025: Life No data, Work No data, Health 2\.5 out of 10\.$/);
    const log = screen.getByRole('region', { name: 'Books' });
    expect(await within(log).findByText('Dune')).toBeInTheDocument();
    expect(within(log).queryByText('Wished')).not.toBeInTheDocument();
    expect(await within(screen.getByRole('region', { name: 'Goals' })).findByText('Set goals on your metrics and logs in Life tracking.')).toBeInTheDocument();
    expect(within(screen.getByRole('region', { name: 'Habits' })).getByRole('button', { name: 'Stretched: Done today' })).toBeInTheDocument();
    expect(await screen.findByRole('img', { name: 'Writing activity' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Moods' })).toHaveAccessibleDescription('Average mood: from Nov 2026 to Nov 2026, lowest 3.8 · Good, highest 3.8 · Good, latest 3.8 · Good.');
    // The journal's tags of the last twelve months, the most used first
    const tags = within(screen.getByRole('region', { name: 'Journal tags' })).getAllByRole('listitem');
    expect(tags.map((tag) => tag.textContent)).toEqual(['#family4 entries', '#work2 entries', '#sea1 entry']);
    expect(authFetch).toHaveBeenCalledTimes(1);
    expect(authFetch.mock.calls[0]![0]).toMatch(/^\/api\/stats\?today=2026-12-06&timeZone=Europe%2FParis$/);
  });

  it('moves between the dashboards as tabs, from the keyboard too', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderLife(<LifeDashboardPage t={t} />, '/life/dashboard');

    const tab = await screen.findByRole('tab', { name: 'Overview' });
    tab.focus();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'Money' })).toHaveFocus();
    expect(screen.getByRole('tabpanel', { name: 'Money' })).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: 'Happiness' })).not.toBeInTheDocument();
    await user.keyboard('{Home}');
    expect(screen.getByRole('tab', { name: 'Overview' })).toHaveAttribute('aria-selected', 'true');
  });

  it('arranges a dashboard: adds, changes, moves and takes off widgets, renames and orders dashboards', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    life.addWidget.mockResolvedValue(ok(widget(11, 'metric')));
    life.updateWidget.mockResolvedValue(ok(widget(1, 'metric')));
    life.deleteWidget.mockResolvedValue(ok({ success: true }));
    life.reorderWidgets.mockResolvedValue(ok(overview));
    life.renameDashboard.mockResolvedValue(ok(overview));
    life.reorderDashboards.mockResolvedValue(ok({ dashboards: [money, overview], limit: 10, widgetLimit: 20 }));
    renderLife(<LifeDashboardPage t={t} />, '/life/dashboard');

    await user.click(await screen.findByRole('button', { name: 'Arrange' }));
    await user.click(screen.getByRole('button', { name: 'Add a widget' }));
    await user.click(screen.getByRole('button', { name: 'Add a widget' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Choose the metric this widget shows.');
    await user.selectOptions(screen.getByLabelText('Metric'), 'Net worth');
    expect(within(screen.getByLabelText('Chart')).queryByRole('option', { name: 'Heatmap' })).not.toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText('Chart'), 'bar');
    await user.click(screen.getByRole('button', { name: 'Add a widget' }));
    expect(life.addWidget).toHaveBeenCalledWith(1, { kind: 'metric', metricId: 2, logId: null, chart: 'bar', span: null });

    await user.click(screen.getByRole('button', { name: 'Change Happiness' }));
    await user.selectOptions(screen.getByLabelText('What it shows'), 'wheel');
    await user.selectOptions(screen.getByLabelText('Periods'), 'quarter');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(life.updateWidget).toHaveBeenCalledWith(1, { kind: 'wheel', metricId: null, logId: null, chart: null, span: 'quarter' });

    const handle = screen.getByRole('button', { name: 'Move Happiness' });
    handle.focus();
    await user.keyboard('{ArrowDown}');
    expect(life.reorderWidgets).toHaveBeenCalledWith(1, [2, 1, 3, 4, 5, 6, 7, 8, 9, 11]);
    await waitFor(() => expect(screen.getByRole('status', { name: '' })).toHaveTextContent('Happiness moved to place 2.'));

    await user.click(screen.getByRole('button', { name: 'Take Books off the dashboard' }));
    const dialog = screen.getByRole('alertdialog', { name: 'Take this widget off?' });
    expect(dialog).toHaveTextContent('Books will be taken off this dashboard. What it shows stays as it is.');
    await user.click(within(dialog).getByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(life.deleteWidget).toHaveBeenCalledWith(5));

    await user.click(screen.getByRole('button', { name: 'Rename' }));
    const name = screen.getByLabelText('Name');
    await user.clear(name);
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Give the dashboard a name.');
    await user.type(name, 'Life');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(life.renameDashboard).toHaveBeenCalledWith(1, 'Life');

    screen.getByRole('button', { name: 'Move Overview' }).focus();
    await user.keyboard('{ArrowDown}');
    expect(life.reorderDashboards).toHaveBeenCalledWith([2, 1]);
  });

  it('starts a writer’s first dashboard from an overview, or an empty one by name', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    life.dashboards.mockResolvedValue(ok({ dashboards: [], limit: 10, widgetLimit: 20 }));
    life.createDashboard.mockResolvedValue(ok({ ...overview, widgets: [] }));
    renderLife(<LifeDashboardPage t={t} />, '/life/dashboard');

    await user.click(await screen.findByRole('button', { name: 'Start with an overview' }));
    expect(life.createDashboard).toHaveBeenCalledWith('Overview', [
      { kind: 'scores', chart: 'line', span: 'month' }, { kind: 'wheel', span: 'year' }, { kind: 'goals' }, { kind: 'habits' }, { kind: 'activity' }, { kind: 'moods' },
    ]);
    await user.click(screen.getByRole('button', { name: 'Start from an empty one' }));
    await user.type(screen.getByLabelText('Name'), 'Money');
    await user.click(screen.getByRole('button', { name: 'Add a dashboard' }));
    expect(life.createDashboard).toHaveBeenLastCalledWith('Money', []);
  });

  it('deletes a dashboard, and leaves out how much is written in quiet mode', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    life.deleteDashboard.mockResolvedValue(ok({ success: true }));
    renderLife(<QuietModeOn><LifeDashboardPage t={t} /></QuietModeOn>, '/life/dashboard');

    expect(await screen.findByText('Quiet mode leaves out how much you write.')).toBeInTheDocument();
    expect((await within(screen.getByRole('region', { name: 'Journal tags' })).findAllByRole('listitem')).map((tag) => tag.textContent)).toEqual(['#family', '#work', '#sea']);
    await user.click(screen.getByRole('button', { name: 'Arrange' }));
    await user.click(screen.getByRole('button', { name: 'Delete this dashboard' }));
    const dialog = screen.getByRole('alertdialog', { name: 'Delete this dashboard?' });
    expect(dialog).toHaveTextContent('Overview and its widgets will be deleted. What they show stays as it is.');
    await user.click(within(dialog).getByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(life.deleteDashboard).toHaveBeenCalledWith(1));
  });

  it('lists the latest life events and the year’s achievements and misfortunes, the counts left out in quiet mode', async () => {
    const event = (id: number, date: string, title: string | null, impact: -2 | -1 | 0 | 1 | 2, areaId: number | null = null) => ({
      id, entryId: 100 + id, date, title, excerpt: '', areaId, impact, photos: [],
    });
    life.dashboards.mockResolvedValue(ok({ dashboards: [{ ...overview, widgets: [widget(12, 'events')] }], limit: 10, widgetLimit: 20 }));
    life.events.mockResolvedValue(ok({
      events: [
        event(1, '2019-05-01', 'Graduated', 2),
        event(2, '2026-03-14', 'Promoted', 1, 3),
        event(3, '2026-08-02', 'Broke my wrist', -2, 5),
        event(4, '2026-09-10', null, 0),
      ],
      limit: 2000,
    }));
    const { unmount } = renderLife(<LifeDashboardPage t={t} />, '/life/dashboard');

    const events = await screen.findByRole('region', { name: 'Life events' });
    const items = await within(events).findAllByRole('listitem');
    expect(items.map((item) => item.textContent)).toEqual([
      '● Untitled entrySeptember 10, 2026 · Neutral',
      '▼▼ Broke my wristAugust 2, 2026 · Health · Very hard',
      '▲ PromotedMarch 14, 2026 · Work · Good',
      '▲▲ GraduatedMay 1, 2019 · Very good',
    ]);
    expect(within(events).getByRole('link', { name: 'Broke my wrist' })).toHaveAttribute('href', '/journal?entry=103');
    expect(within(events).getByText('2026 so far: achievements 1 · misfortunes 1')).toBeInTheDocument();
    expect(within(events).getByRole('link', { name: 'Open the life timeline' })).toHaveAttribute('href', '/life/timeline');
    unmount();

    renderLife(<QuietModeOn><LifeDashboardPage t={t} /></QuietModeOn>, '/life/dashboard');
    const quiet = await screen.findByRole('region', { name: 'Life events' });
    expect(await within(quiet).findByRole('link', { name: 'Promoted' })).toBeInTheDocument();
    expect(within(quiet).queryByText(/so far/)).not.toBeInTheDocument();
  });

  it('leaves sensitive areas off dashboards (scores, wheel, habits, events, and metric/log widgets), while letting writers remove hidden widgets in Arrange mode', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    life.areas.mockResolvedValue(ok({
      areas: [
        area({ id: 1, name: 'Life', sensitive: true }),
        area({ id: 2, name: 'Assets' }),
        area({ id: 3, name: 'Work' }),
        area({ id: 5, name: 'Health' }),
      ],
      limit: 50,
    }));
    renderLife(<LifeDashboardPage t={t} />, '/life/dashboard');

    expect(await screen.findByRole('region', { name: 'Net worth' })).toBeInTheDocument();
    // Metric, log and habit widgets from the sensitive Life area are hidden, and Life is left off scores and wheel
    expect(screen.queryByRole('img', { name: 'Happiness' })).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Books' })).not.toBeInTheDocument();
    expect(within(screen.getByRole('region', { name: 'Habits' })).queryByRole('button', { name: /Stretched/ })).not.toBeInTheDocument();
    const scoresTable = await screen.findByRole('table', { name: 'Scores month by month' });
    expect(within(scoresTable).getAllByRole('rowheader').map((cell) => cell.textContent)).toEqual(['Life score', 'Work', 'Health']);
    const wheel = screen.getByRole('region', { name: 'Wheel of life' });
    expect(within(wheel).getAllByRole('rowheader').map((cell) => cell.textContent)).toEqual(['Work', 'Health']);
    // Values and log items of the sensitive area were never fetched for the dashboard
    expect(life.values).not.toHaveBeenCalledWith(1);
    expect(life.items).not.toHaveBeenCalledWith(4);

    // Arranging reveals hidden sensitive widgets with a note so they can still be removed, and keeps sensitive metrics out of the picker
    await user.click(screen.getByRole('button', { name: 'Arrange' }));
    expect(screen.getAllByText('Hidden on dashboards because its area is marked sensitive.')).toHaveLength(2);
    await user.click(screen.getByRole('button', { name: 'Add a widget' }));
    expect(within(screen.getByLabelText('Metric')).queryByRole('option', { name: 'Happiness' })).not.toBeInTheDocument();
  });

  it('renders stacked bar and pie charts with accessible table toggles, and offers stacked only for scores widgets', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    life.dashboards.mockResolvedValue(ok({
      dashboards: [{
        id: 1,
        name: 'Charts',
        position: 0,
        widgets: [
          widget(1, 'scores', { metricId: null, chart: 'stacked', span: 'month', position: 0 }),
          widget(2, 'scores', { metricId: null, chart: 'pie', span: 'month', position: 1 }),
          widget(3, 'metric', { metricId: 1, chart: 'pie', position: 2 }),
        ],
      }],
      limit: 10,
      widgetLimit: 20,
    }));
    renderLife(<LifeDashboardPage t={t} />, '/life/dashboard');

    const regions = await screen.findAllByRole('region', { name: 'Scores month by month' });
    expect(regions).toHaveLength(2);
    // Stacked chart draws SVG rectangles and toggles to table
    expect(await within(regions[0]!).findByRole('img', { name: 'Scores month by month' })).toBeInTheDocument();
    // Pie chart renders slices, legend, and toggles to table with Share column
    expect(await within(regions[1]!).findByRole('img', { name: 'Scores month by month' })).toBeInTheDocument();
    await user.click(within(regions[1]!).getByRole('button', { name: 'Show as table' }));
    expect(within(regions[1]!).getByRole('columnheader', { name: 'Share' })).toBeInTheDocument();

    // Metric pie chart renders distribution and toggles to table
    const metricRegion = screen.getByRole('region', { name: 'Happiness' });
    expect(await within(metricRegion).findByRole('img', { name: 'Happiness' })).toBeInTheDocument();

    // Stacked is not offered for single-metric widgets, but is offered for scores widgets
    await user.click(screen.getByRole('button', { name: 'Arrange' }));
    await user.click(screen.getByRole('button', { name: 'Add a widget' }));
    expect(within(screen.getByLabelText('Chart')).queryByRole('option', { name: 'Stacked bars' })).not.toBeInTheDocument();
    expect(within(screen.getByLabelText('Chart')).getByRole('option', { name: 'Pie' })).toBeInTheDocument();
    expect(within(screen.getByLabelText('Chart')).getByRole('option', { name: 'Calendar' })).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText('Metric'), 'Happiness');
    expect(within(screen.getByLabelText('Chart')).queryByRole('option', { name: 'Calendar' })).not.toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText('Metric'), 'Stretched');
    expect(within(screen.getByLabelText('Chart')).getByRole('option', { name: 'Calendar' })).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText('What it shows'), 'scores');
    expect(within(screen.getByLabelText('Chart')).getByRole('option', { name: 'Stacked bars' })).toBeInTheDocument();
    expect(within(screen.getByLabelText('Chart')).queryByRole('option', { name: 'Calendar' })).not.toBeInTheDocument();
  });

  it('renders a daily calendar chart widget with an accessible table toggle', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    life.dashboards.mockResolvedValue(ok({
      dashboards: [{
        id: 1,
        name: 'Daily',
        position: 0,
        widgets: [widget(1, 'metric', { metricId: 3, chart: 'calendar', position: 0 })],
      }],
      limit: 10,
      widgetLimit: 20,
    }));
    renderLife(<LifeDashboardPage t={t} />, '/life/dashboard');

    const region = await screen.findByRole('region', { name: 'Stretched' });
    expect(await within(region).findByRole('img', { name: 'Stretched' })).toHaveAccessibleDescription(/2 recorded days/);
    await user.click(within(region).getByRole('button', { name: 'Show as table' }));
    expect(within(region).getByRole('columnheader', { name: 'Day' })).toBeInTheDocument();
  });
});

import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { LifeValue } from '../../services/api';
import { EMPTY_STATS } from '../Stats/emptyStats';
import LifeCorrelationsPage from './LifeCorrelationsPage';
import { area, lifeServiceMock, metric, ok, renderLife, t } from './life.test-helpers';

const service = vi.hoisted(() => ({ current: null as unknown }));
const authFetch = vi.hoisted(() => vi.fn());
vi.mock('../../hooks/useAuthenticatedService', () => ({ useAuthenticatedService: () => service.current }));
vi.mock('../../contexts/AuthContext', () => ({ useAuth: () => ({ authFetch }) }));
vi.mock('../../utils/timeZone', async (importOriginal) => ({ ...await importOriginal<typeof import('../../utils/timeZone')>(), writersTimeZone: () => 'Europe/Paris' }));

const MONTHS = ['2025-07', '2025-08', '2025-09', '2025-10', '2025-11', '2025-12', '2026-01', '2026-02'];
const HAPPINESS = [2, 3, 3, 4, 4, 5, 5, 5];
const STRESS = [5, 4, 4, 3, 3, 2, 1, 1];
const MOODS = [2, 3, 3, 4, 4, 5, 4, 5];
const value = (metricId: number, period: string, number: number): LifeValue => ({ metricId, period, value: number, text: null, notApplicable: false, counted: false });
const stats = {
  ...EMPTY_STATS,
  thoughtsPerDay: Object.fromEntries(MONTHS.map((month) => [`${month}-05`, 1])),
  wordsPerDay: Object.fromEntries(MONTHS.map((month, index) => [`${month}-05`, 100 * (index + 1)])),
  thoughtsPerTag: { work: 4 },
  tagsPerMonth: Object.fromEntries(MONTHS.slice(0, 4).map((month) => [month, { work: 1 }])),
  moods: { ...EMPTY_STATS.moods, months: MONTHS.map((month, index) => ({ month, average: MOODS[index]!, entries: 1 })) },
};
const answer = (body: unknown, status = 200) => async () => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
let life: ReturnType<typeof lifeServiceMock>;

describe('LifeCorrelationsPage', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-02-20T12:00:00'));
    life = lifeServiceMock();
    service.current = life;
    authFetch.mockImplementation(answer(stats));
    life.areas.mockResolvedValue(ok({ areas: [area({ id: 1, name: 'Health' }), area({ id: 2, name: 'Work', icon: '💼' })], limit: 50 }));
    life.inputs.mockResolvedValue(ok({
      metrics: [
        metric({ id: 1, areaId: 1, name: 'Happiness' }),
        metric({ id: 3, areaId: 1, name: 'Notes', type: 'text', position: 1 }),
        metric({ id: 2, areaId: 2, name: 'Stress', direction: 'lower' }),
      ],
      logs: [],
    }));
    life.values.mockImplementation(async (areaId: number) => ok({
      values: areaId === 1
        ? MONTHS.map((month, index) => value(1, month, HAPPINESS[index]!))
        : MONTHS.map((month, index) => value(2, month, STRESS[index]!)),
    }));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it('tells the strongest links in words and draws a pair as a scatter plot, or as a table', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderLife(<LifeCorrelationsPage t={t} />, '/life/correlations');

    expect(await screen.findByRole('heading', { level: 1, name: 'Correlations' })).toBeInTheDocument();
    expect(await screen.findByText('When Happiness (🏃 Health) is higher, Stress (💼 Work) tends to be lower.')).toBeInTheDocument();
    expect(screen.getByText('Happiness (🏃 Health) and Mood tend to rise and fall together.')).toBeInTheDocument();
    expect(screen.getAllByText(/^Strongly linked: r = [+-]0\.\d\d over 8 months\.$/).length).toBeGreaterThanOrEqual(2);
    const insights = screen.getByRole('region', { name: 'Insights' });
    expect(within(insights).getByText('In months when Happiness (🏃 Health) was above 4, Stress (💼 Work) averaged 1.33; in the other months, 3.8.')).toBeInTheDocument();
    expect(within(insights).queryByText('Worth a look')).not.toBeInTheDocument();
    expect(authFetch.mock.calls[0]![0]).toMatch(/^\/api\/stats\?today=2026-02-20&timeZone=Europe%2FParis$/);

    await user.click(screen.getByRole('button', { name: 'Scatter plot of Stress (💼 Work) against Happiness (🏃 Health)' }));
    const plot = screen.getByRole('img', { name: 'Stress (💼 Work) against Happiness (🏃 Health)' });
    expect(plot).toHaveAccessibleDescription(/^Strongly linked: r = -0\.\d\d over 8 months\. Each dot is a period\. Happiness \(🏃 Health\) goes from 2 to 5, Stress \(💼 Work\) from 1 to 5;/);
    expect(plot.querySelectorAll('.life-scatter-dot')).toHaveLength(8);
    await waitFor(() => expect(screen.getByRole('heading', { level: 2, name: 'Scatter plot' })).toHaveFocus());

    await user.click(within(screen.getByRole('region', { name: 'Scatter plot' })).getByRole('button', { name: 'Show as table' }));
    const table = screen.getByRole('table', { name: 'Stress (💼 Work) against Happiness (🏃 Health)' });
    expect(within(table).getAllByRole('row')).toHaveLength(9);
    expect(within(table).getByRole('row', { name: 'July 2025 2 5' })).toBeInTheDocument();
  });

  it('compares an area’s metrics with the journal’s mood and writing in a matrix, or the journal’s own series', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderLife(<LifeCorrelationsPage t={t} />, '/life/correlations');

    const matrix = await screen.findByRole('table', { name: 'Correlations in 🏃 Health' });
    expect(within(matrix).getAllByRole('columnheader').map((header) => header.textContent)).toEqual(['Happiness', 'Mood', 'Days written']);
    expect(within(matrix).queryByText('Notes')).not.toBeInTheDocument();
    // Writing every month the same once leaves days written flat: no correlation with it
    expect(within(within(matrix).getByRole('row', { name: /^Days written/ })).getAllByText('Too few periods with both')).toHaveLength(2);
    const cell = within(matrix).getByRole('button', { name: /^Happiness and Mood\. Strongly linked: r = \+0\.\d\d over 8 months\.$/ });
    await user.click(cell);
    expect(cell).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('img', { name: 'Mood against Happiness (🏃 Health)' })).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('Compare'), 'Your journal');
    const journal = screen.getByRole('table', { name: 'Correlations in Your journal' });
    expect(within(journal).getAllByRole('columnheader').map((header) => header.textContent)).toEqual(['Mood', 'Days written', 'Words written', 'Entries tagged work']);
    expect(within(journal).getByRole('button', { name: /^Mood and Words written\. / })).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('Periods'), 'Years');
    expect(screen.getByText(/^Nothing moves together clearly yet\./)).toBeInTheDocument();
  });

  it('compares the metrics alone when the journal cannot be read, and says when there is nothing to compare', async () => {
    authFetch.mockImplementation(answer({ message: 'down' }, 500));
    const { unmount } = renderLife(<LifeCorrelationsPage t={t} />, '/life/correlations');

    expect(await screen.findByText('Your journal’s moods and writing could not be read, so only your metrics are compared.')).toBeInTheDocument();
    expect(screen.getByText('When Happiness (🏃 Health) is higher, Stress (💼 Work) tends to be lower.')).toBeInTheDocument();
    expect(screen.getByLabelText('Compare')).not.toHaveTextContent('Your journal');
    unmount();

    authFetch.mockImplementation(answer(EMPTY_STATS));
    life.inputs.mockResolvedValue(ok({ metrics: [], logs: [] }));
    renderLife(<LifeCorrelationsPage t={t} />, '/life/correlations');
    expect(await screen.findByText(/^Nothing to compare yet\./)).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('compares each period with the next one, rows first, and a series with itself', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderLife(<LifeCorrelationsPage t={t} />, '/life/correlations');

    await user.selectOptions(await screen.findByLabelText('Compared with'), 'The next period');
    expect(screen.getByText(/^Each period is compared with a later one/)).toBeInTheDocument();
    expect(screen.getAllByText(/tends to be (higher|lower) the next month\.$/).length).toBeGreaterThan(0);
    const matrix = screen.getByRole('table', { name: 'Correlations in 🏃 Health, each row with each column the next month' });
    expect(within(matrix).getByRole('button', { name: /^Happiness and Happiness, the next month\. Strongly linked: r = \+0\.\d\d over 7 months\.$/ })).toBeInTheDocument();
    await user.click(within(matrix).getByRole('button', { name: /^Happiness and Mood, the next month\. / }));
    expect(screen.getByRole('img', { name: 'Mood, the next month against Happiness (🏃 Health)' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Mood, the next month against Happiness (🏃 Health)' }).querySelectorAll('.life-scatter-dot')).toHaveLength(7);
  });

  it('shows the seasons of any series by month or quarter of the year, and none by year', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderLife(<LifeCorrelationsPage t={t} />, '/life/correlations');

    expect(await screen.findByText('Happiness (🏃 Health) is highest in January (5 on average) and lowest in July (2).')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Happiness (🏃 Health) by month of the year' })).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText('Seasons of'), 'Mood');
    expect(screen.getByText('Mood is highest in February (5 on average) and lowest in July (2).')).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('Periods'), 'Quarters');
    expect(screen.getByRole('img', { name: 'Mood by quarter of the year' })).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText('Periods'), 'Years');
    expect(screen.queryByRole('heading', { name: 'Seasons' })).not.toBeInTheDocument();
  });

  it('tells a latest value far from the usual as worth a look when it is worse', async () => {
    life.values.mockImplementation(async (areaId: number) => ok({
      values: areaId === 1
        ? MONTHS.map((month, index) => value(1, month, HAPPINESS[index]!))
        : MONTHS.map((month, index) => value(2, month, [2, 2, 2, 3, 2, 2, 2, 5][index]!)),
    }));
    renderLife(<LifeCorrelationsPage t={t} />, '/life/correlations');

    const insights = await screen.findByRole('region', { name: 'Insights' });
    const alert = within(insights).getAllByRole('listitem')[0]!;
    expect(alert).toHaveTextContent('Worth a look');
    expect(alert).toHaveTextContent('February 2026: Stress (💼 Work) was unusually high, 5 against 2.14 on average before.');
    expect(alert).toHaveClass('life-insight--worse');
  });

  it('compares the most mentioned people with the journal’s series', async () => {
    Object.assign(life, { mentionsByMonth: vi.fn().mockResolvedValue(ok({ people: [{ personId: 4, name: 'Iris', months: MONTHS.slice(0, 4).map((month) => ({ month, entries: 1 })) }] })) });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderLife(<LifeCorrelationsPage t={t} />, '/life/correlations');

    await user.selectOptions(await screen.findByLabelText('Compare'), 'Your journal');
    const journal = screen.getByRole('table', { name: 'Correlations in Your journal' });
    expect(within(journal).getAllByRole('columnheader').map((header) => header.textContent)).toContain('Entries mentioning Iris');
    expect(within(journal).getByRole('button', { name: /^Entries mentioning Iris and Mood\. / })).toBeInTheDocument();
  });
});


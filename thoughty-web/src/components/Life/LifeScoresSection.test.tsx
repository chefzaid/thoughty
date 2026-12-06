import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { LifeValue } from '../../services/api';
import { QuietModeOn } from '../../test/quietMode';
import { getTranslation } from '../../utils/translations';
import { area, metric, t } from './life.test-helpers';
import { lifeWords } from './lifeCells';
import { areaCharts, metricChart } from './lifeCharts';
import LifeScoresSection from './LifeScoresSection';
import { lifeMetricStats } from './lifeStats';
import { averageText, headlineText, lifePeriodText, runText, scaleText, scoreText } from './lifeStatsFormat';
import { lifeCellKey } from './lifeValues';

const value = (metricId: number, period: string, number: number | null, notApplicable = false): LifeValue => ({ metricId, period, value: number, text: null, notApplicable, counted: false });
const mapOf = (values: LifeValue[]) => new Map(values.map((each) => [lifeCellKey(each.metricId, each.period), each]));
const words = lifeWords(t);

const happiness = metric({ id: 1, labels: [{ value: 4, label: 'Good' }, { value: 5, label: 'Excellent' }] });
const stress = metric({ id: 2, name: 'Stress', direction: 'lower', labels: [] });
const weight = metric({ id: 3, name: 'Weight', type: 'number', frequency: 'year', direction: 'neutral', minValue: 0, maxValue: null, unit: 'kg', labels: [] });
const notes = metric({ id: 4, name: 'Notes', type: 'text', labels: [] });
const values = mapOf([
  value(1, '2025-11', 3), value(1, '2025-12', 4), value(1, '2026-01', 5), value(1, '2026-02', 4), value(1, '2026-03', null, true), value(1, '2026-04', 5),
  value(2, '2025-12', 2), value(2, '2026-01', 4),
  value(3, '2025', 80.5),
]);

describe('lifeStatsFormat', () => {
  it('writes scores in the metric’s own words', () => {
    expect(averageText(happiness, 4.2, words, 'en', t)).toBe('4.2 · Good');
    expect(averageText(stress, 2.25, words, 'en', t)).toBe('2.3');
    expect(averageText(metric({ type: 'frequency' }), 2.4, words, 'en', t)).toBe('2.4 · Sometimes');
    expect(averageText(metric({ type: 'trend' }), 1.2, words, 'en', t)).toBe('1.2 · + Better');
    expect(averageText(metric({ type: 'boolean' }), 0.6, words, 'en', t)).toBe('60% yes');
    expect(averageText(metric({ type: 'duration', unit: 'hours' }), 7.25, words, 'en', t)).toBe('7:15');
    expect(averageText(metric({ type: 'duration', unit: 'days' }), 2.5, words, 'fr', (key, params) => getTranslation('fr', key, params))).toBe('2,5 jours');
    expect(averageText(weight, 78.125, words, 'en', t)).toBe('78.13 kg');
    expect(scoreText(happiness, 5, words, 'en', t)).toBe('5 · Excellent');
    expect(scoreText(weight, 80.5, words, 'en', t)).toBe('80.5 kg');
  });

  it('names periods, runs and scales for the reader', () => {
    expect(lifePeriodText('day', '2026-03-02', 'en', t)).toBe('March 2, 2026');
    expect(lifePeriodText('week', '2026-03-02', 'en', t)).toBe('week 10 of 2026');
    expect(lifePeriodText('month', '2026-03', 'fr', t)).toBe('mars 2026');
    expect(lifePeriodText('quarter', '2026-Q2', 'en', t)).toBe('Quarter 2 2026');
    expect(lifePeriodText('year', '2026', 'en', t)).toBe('2026');
    expect(runText('month', { length: 3, first: '2026-01', last: '2026-03' }, 'en', t)).toBe('3 months in a row, January 2026 to March 2026');
    expect(scaleText(happiness, 'en', t)).toBe('Rating 1–5');
    expect(scaleText(weight, 'en', t)).toBe('Number (kg)');
    expect(scaleText(metric({ type: 'boolean' }), 'en', t)).toBe('Yes or no');
  });

  it('heads a choice with the option chosen most, and a summary with nothing with nothing', () => {
    const company = metric({ id: 9, type: 'choice', labels: [{ value: 1, label: 'Alone' }, { value: 2, label: 'Friends' }] });
    const stats = lifeMetricStats(area(), company, [company], mapOf([value(9, '2026-01', 2), value(9, '2026-02', 2), value(9, '2026-03', 1)]), '2026-04-10');
    expect(headlineText(company, stats.current.allTime, words, 'en', t)).toBe('Friends (67%)');
    expect(headlineText(company, { ...stats.current.allTime, count: 0 }, words, 'en', t)).toBeNull();
  });
});

describe('lifeCharts', () => {
  it('charts a monthly metric with its yearly average, and a daily one month by month', () => {
    const chart = metricChart(lifeMetricStats(area(), happiness, [happiness], values, '2026-05-10').current, words, 'en', t)!;
    expect(chart.title).toBe('Happiness over time');
    expect(chart.periods).toEqual(['November 2025', 'December 2025', 'January 2026', 'February 2026', 'March 2026', 'April 2026']);
    expect(chart.series.map((line) => line.name)).toEqual(['Happiness', 'Yearly average']);
    expect(chart.series[0]?.values).toEqual([3, 4, 5, 4, null, 5]);
    expect(chart.series[1]?.values).toEqual([3.5, 3.5, 14 / 3, 14 / 3, 14 / 3, 14 / 3]);
    expect(chart.ticks).toEqual([{ index: 0, label: '2025' }, { index: 2, label: '2026' }]);
    expect(chart.levels).toEqual([1, 2, 3, 4, 5]);
    expect([chart.format(4), chart.format(3.5), chart.formatLevel(4)]).toEqual(['4 · Good', '3.5 · Good', '4']);

    const sleep = metric({ id: 5, type: 'duration', frequency: 'day', unit: 'hours', minValue: 0, maxValue: 24, labels: [] });
    const daily = metricChart(lifeMetricStats(area(), sleep, [sleep], mapOf([value(5, '2026-03-30', 7), value(5, '2026-03-31', 8), value(5, '2026-05-01', 6)]), '2026-05-02').current, words, 'en', t)!;
    expect(daily.periods).toEqual(['Mar 2026', 'Apr 2026', 'May 2026']);
    expect(daily.series[0]).toMatchObject({ name: 'Monthly average', values: [7.5, null, 6] });
    expect(daily.scale.low).toBeLessThan(6);
    expect(daily.scale.high).toBeGreaterThan(7.5);
  });

  it('charts a yearly metric alone, nothing for a metric without values, and an area’s metrics on a shared scale', () => {
    const yearly = metricChart(lifeMetricStats(area(), weight, [weight], values, '2026-05-10').current, words, 'en', t)!;
    expect(yearly.series.map((line) => line.name)).toEqual(['Weight']);
    expect(yearly.periodHeader).toBe('Year');
    expect(yearly.formatLevel(80)).toBe('80');
    expect(metricChart(lifeMetricStats(area(), notes, [notes], values, '2026-05-10').current, words, 'en', t)).toBeNull();

    const all = [happiness, stress, weight].map((each) => lifeMetricStats(area(), each, [happiness, stress, weight], values, '2026-05-10'));
    const [together, ...others] = areaCharts(all, words, 'en', t);
    expect(others).toEqual([]);
    expect(together).toMatchObject({ title: 'Yearly averages: Rating 1–5', periods: ['2025', '2026'] });
    expect(together?.series.map((line) => [line.name, line.values])).toEqual([['Happiness', [3.5, 14 / 3]], ['Stress', [2, 4]]]);
    const yesNo = metric({ id: 7, type: 'boolean', labels: [] });
    const shares = areaCharts([lifeMetricStats(area(), yesNo, [yesNo], mapOf([value(7, '2026-01', 1)]), '2026-05-10'), lifeMetricStats(area(), { ...yesNo, id: 8 }, [], mapOf([value(8, '2026-01', 0)]), '2026-05-10')], words, 'en', t);
    expect(shares[0]?.levels).toEqual([0, 0.5, 1]);
    expect(shares[0]?.formatLevel(0.5)).toBe('50%');
  });
});

describe('LifeScoresSection', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-05-10T12:00:00'));
  });

  afterEach(() => vi.useRealTimers());

  const renderSection = (options: { wrapper?: typeof QuietModeOn } = {}) =>
    render(<LifeScoresSection area={area()} metrics={[happiness, stress, weight, notes]} values={values} language="en" t={t} />, options);

  it('averages every metric but texts, and shows one metric’s scores, runs, chart and tables', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderSection();

    const averages = screen.getByRole('table', { name: 'Averages' });
    expect(within(averages).getAllByRole('rowheader').map((header) => header.textContent)).toEqual(['Happiness', 'Stress', 'Weight (kg)']);
    expect(within(averages).getAllByRole('row')[1]).toHaveTextContent('Happiness4.2 · Good4.7 · Excellent3.5 · Good3November 20255 · ExcellentApril 2026');
    expect(within(averages).getAllByRole('row')[3]).toHaveTextContent('Weight (kg)80.5 kg—No data80.5 kg');

    expect(screen.getAllByRole('definition').map((item) => item.textContent)).toEqual([
      '4.2 · Good', '3November 2025', '5 · ExcellentApril 2026', '4.0 · Good', '0.75', 'April 2026: your best month of 5',
      '—No data', '2 months in a row, November 2025 to December 2025', '5', '1', '0',
    ]);
    expect(screen.getByRole('img', { name: 'Happiness over time' })).toBeInTheDocument();
    expect(screen.getByRole('table', { name: 'Share of periods at each value: Happiness' })).toBeInTheDocument();

    await user.click(screen.getAllByRole('button', { name: 'Show as table' })[0]!);
    expect(screen.getAllByRole('button', { name: 'Show as table' })[0]).toHaveAttribute('aria-pressed', 'true');
    expect(within(screen.getByRole('table', { name: 'Happiness over time' })).getAllByRole('row')).toHaveLength(7);

    await user.selectOptions(screen.getByLabelText('Scores of'), 'Weight (kg)');
    expect(screen.getByRole('img', { name: 'Weight over time' })).toBeInTheDocument();
    expect(screen.queryByText('Best run')).not.toBeInTheDocument();

    // Ratings from 1 to 5 together, year by year
    expect(screen.getByRole('img', { name: 'Yearly averages: Rating 1–5' })).toHaveAccessibleDescription('Happiness: from 2025 to 2026, lowest 3.5, highest 4.7, latest 4.7. Stress: from 2025 to 2026, lowest 2.0, highest 4.0, latest 4.0.');
    expect(screen.queryByLabelText('Scale')).not.toBeInTheDocument();
  });

  it('leaves out the counts and the records in quiet mode', () => {
    renderSection({ wrapper: QuietModeOn });
    expect(screen.queryByText('Values')).not.toBeInTheDocument();
    expect(screen.queryByText('Latest record')).not.toBeInTheDocument();
    expect(within(screen.getByRole('table', { name: 'Happiness by year' })).getAllByRole('columnheader').map((header) => header.textContent)).toEqual(['Year', 'Average', 'Median', 'Lowest', 'Highest']);
  });

  it('scores a metric quarter by quarter, and draws its moving average when asked', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderSection();

    const quarters = screen.getByRole('table', { name: 'Happiness by quarter' });
    expect(within(quarters).getAllByRole('rowheader').map((header) => header.textContent)).toEqual(['Quarter 4 2025', 'Quarter 1 2026', 'Quarter 2 2026']);
    await user.selectOptions(screen.getByLabelText('Moving average'), '3');
    expect(screen.getByRole('img', { name: 'Happiness over time' }).getAttribute('aria-describedby')).toBeTruthy();
    expect(screen.getAllByText('Moving average (3 periods)').length).toBeGreaterThan(0);
  });

  it('chooses among the scales the area’s metrics share, and says when there is nothing to score', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const often = [metric({ id: 11, name: 'Out', type: 'frequency', labels: [] }), metric({ id: 12, name: 'Calls', type: 'frequency', labels: [] })];
    const more = mapOf([value(11, '2026-01', 2), value(12, '2026-01', 3)]);
    render(<LifeScoresSection area={area()} metrics={[happiness, stress, ...often]} values={new Map([...values, ...more])} language="en" t={t} />);
    await user.selectOptions(screen.getByLabelText('Scale'), 'Yearly averages: How often');
    expect(screen.getByRole('img', { name: 'Yearly averages: How often' })).toBeInTheDocument();
  });

  it('has no scores for an area with only texts', () => {
    render(<LifeScoresSection area={area()} metrics={[notes]} values={new Map()} language="en" t={t} />);
    expect(screen.getByText('Add a metric to see its scores here. Texts have none.')).toBeInTheDocument();
  });

  it('keeps an earlier definition’s scores apart, and says when a metric has no values yet', async () => {
    const outOfTen = metric({ id: 20, maxValue: 10, archived: true, endsOn: '2025-12-31', replacedByMetricId: 21, labels: [] });
    const undated = metric({ ...outOfTen, endsOn: null });
    const now = metric({ id: 21, startsOn: '2026-01-01', replacesMetricId: 20, labels: [] });
    const earlier = mapOf([value(20, '2025-06', 8)]);
    const { rerender } = render(<LifeScoresSection area={area()} metrics={[outOfTen, now]} values={earlier} language="en" t={t} />);
    expect(screen.getByText('Before, as Happiness (Rating 1–10 · Monthly) until December 31, 2025, on another scale: its scores stay apart.')).toBeInTheDocument();
    expect(screen.getByText('No values yet.')).toBeInTheDocument();
    expect(screen.getByRole('table', { name: 'Happiness (Rating 1–10 · Monthly) by year' })).toBeInTheDocument();
    rerender(<LifeScoresSection area={area()} metrics={[undated, now]} values={earlier} language="en" t={t} />);
    expect(screen.getByText('Before, as Happiness (Rating 1–10 · Monthly), on another scale: its scores stay apart.')).toBeInTheDocument();
  });
});

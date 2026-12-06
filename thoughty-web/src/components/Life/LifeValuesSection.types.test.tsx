import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { LifeMetric, LifeValue } from '../../services/api';
import { getTranslation } from '../../utils/translations';
import LifeValuesSection from './LifeValuesSection';
import { area, lifeServiceMock, metric, renderLife, t } from './life.test-helpers';
import { lifeCellKey } from './lifeValues';
import { setWritersCalendar } from '../../utils/writersCalendar';

const service = vi.hoisted(() => ({ current: null as unknown }));
vi.mock('../../hooks/useAuthenticatedService', () => ({ useAuthenticatedService: () => service.current }));

const sleep = metric({ id: 10, name: 'Sleep', type: 'duration', frequency: 'day', unit: 'hours', minValue: null, maxValue: 24, labels: [] });
const gym = metric({ id: 11, name: 'Gym', type: 'boolean', frequency: 'day', minValue: 0, maxValue: 1, labels: [] });
const program = metric({ id: 12, name: 'Program', type: 'choice', frequency: 'week', minValue: null, maxValue: null, labels: [{ value: 1, label: 'Push' }, { value: 2, label: 'Pull' }] });
const rest = metric({ id: 13, name: 'Rest', type: 'frequency', frequency: 'quarter', minValue: 0, maxValue: 4, labels: [] });
const form = metric({ id: 14, name: 'Form', type: 'trend', frequency: 'year', minValue: -2, maxValue: 2, labels: [] });
const notes = metric({ id: 15, name: 'Notes', type: 'text', frequency: 'year', minValue: null, maxValue: null, labels: [] });
const recorded: LifeValue[] = [
  { metricId: 10, period: '2026-06-02', value: 7.5, text: null, notApplicable: false, counted: false },
  { metricId: 11, period: '2026-06-02', value: 1, text: null, notApplicable: false, counted: false },
  { metricId: 12, period: '2026-03-02', value: 2, text: null, notApplicable: false, counted: false },
  { metricId: 13, period: '2026-Q1', value: 3, text: null, notApplicable: false, counted: false },
  { metricId: 14, period: '2025', value: 2, text: null, notApplicable: false, counted: false },
  { metricId: 15, period: '2025', value: null, text: 'Moved to Lisbon', notApplicable: false, counted: false },
];

function renderSection(metrics: LifeMetric[], language: 'en' | 'fr' = 'en', onSave = vi.fn().mockResolvedValue(null)) {
  const translate = (key: string, params?: Record<string, string | number>) => getTranslation(language, key, params);
  service.current = lifeServiceMock();
  renderLife(
    <LifeValuesSection
      area={area()}
      metrics={metrics}
      values={new Map(recorded.map((value) => [lifeCellKey(value.metricId, value.period), value]))}
      language={language}
      onSave={onSave}
      onReport={vi.fn()}
      t={language === 'en' ? t : translate}
    />,
  );
  return onSave;
}

const cell = (name: string) => screen.getByRole('textbox', { name });

describe('LifeValuesSection types and frequencies', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-06-15T12:00:00'));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it('lays the daily metrics out a month at a time, a row per day, and moves between months', async () => {
    const user = userEvent.setup();
    const onSave = renderSection([sleep, gym]);

    const daily = screen.getByRole('table', { name: 'Daily metrics, June 2026' });
    expect(within(daily).getAllByRole('columnheader').map((header) => header.textContent)).toEqual(['Day', 'Sleep (hours)', 'Gym']);
    expect(within(daily).getAllByRole('rowheader')).toHaveLength(30);
    expect(cell('Sleep, Tuesday, June 2, 2026')).toHaveValue('7:30');
    expect(cell('Gym, Tuesday, June 2, 2026')).toHaveValue('Yes');
    expect(cell('Gym, Tuesday, June 2, 2026')).toHaveAttribute('inputmode', 'text');
    expect(cell('Sleep, Tuesday, June 2, 2026')).toHaveAttribute('inputmode', 'decimal');
    expect(cell('Gym, Tuesday, June 2, 2026')).toHaveAccessibleDescription('Gym Yes · No');

    await user.click(cell('Sleep, Wednesday, June 3, 2026'));
    await user.keyboard('6h45{ArrowRight}');
    expect(onSave).toHaveBeenCalledWith(sleep, '2026-06-03', { value: 6.75, text: null, notApplicable: false });
    expect(cell('Gym, Wednesday, June 3, 2026')).toHaveFocus();
    await user.keyboard('n{Enter}');
    expect(onSave).toHaveBeenLastCalledWith(gym, '2026-06-03', { value: 0, text: null, notApplicable: false });

    await user.click(screen.getByRole('button', { name: 'Previous month' }));
    expect(screen.getByRole('table', { name: 'Daily metrics, May 2026' })).toBeInTheDocument();
    expect(cell('Sleep, Sunday, May 31, 2026')).toHaveValue('');
    await user.click(screen.getByRole('button', { name: 'Next month' }));
    await user.click(screen.getByRole('button', { name: 'Next month' }));
    expect(screen.getByRole('heading', { name: 'July 2026' })).toBeInTheDocument();
  });

  it('gives a weekly metric a year × week grid, leaving out week 53 where a year has none', async () => {
    const user = userEvent.setup();
    const onSave = renderSection([program]);

    const weekly = screen.getByRole('table', { name: 'Program' });
    expect(within(weekly).getAllByRole('columnheader')).toHaveLength(54);
    expect(within(weekly).getByRole('columnheader', { name: 'W53' })).toHaveAttribute('title', 'Week 53');
    expect(cell('Program, week 10 of 2026, from March 2, 2026')).toHaveValue('Pull');
    expect(screen.queryByRole('textbox', { name: /Program, week 53 of 2025/ })).not.toBeInTheDocument();
    expect(cell('Program, week 53 of 2026, from December 28, 2026')).toBeInTheDocument();
    expect(cell('Program, week 10 of 2026, from March 2, 2026')).toHaveAccessibleDescription('1 Push · 2 Pull');

    await user.click(cell('Program, week 11 of 2026, from March 9, 2026'));
    await user.keyboard('1{Enter}');
    expect(onSave).toHaveBeenCalledWith(program, '2026-03-09', { value: 1, text: null, notApplicable: false });
    await user.click(cell('Program, week 12 of 2026, from March 16, 2026'));
    await user.keyboard('legs{Enter}');
    expect(screen.getByText('Program, week 12 of 2026, from March 16, 2026: Type one of Push, Pull, the start of it or its number.')).toBeInTheDocument();
  });

  it('starts the weeks on the writer’s week start: from Sunday, a week holds most of the Monday week of the same number', async () => {
    setWritersCalendar({ timeZone: 'America/New_York', weekStart: 'sunday' });
    const user = userEvent.setup();
    const onSave = renderSection([program]);

    // 4 January 2026 is a Sunday: week 1 starts on it, and 2026 has 52 weeks from Sunday
    expect(cell('Program, week 1 of 2026, from January 4, 2026')).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: /Program, week 53 of 2026/ })).not.toBeInTheDocument();
    await user.click(cell('Program, week 10 of 2026, from March 8, 2026'));
    await user.keyboard('2{Enter}');
    expect(onSave).toHaveBeenCalledWith(program, '2026-03-08', { value: 2, text: null, notApplicable: false });
  });

  it('gives a quarterly metric a year × quarter grid, in the reader’s words', async () => {
    const user = userEvent.setup();
    const onSave = renderSection([rest], 'fr');

    const quarterly = screen.getByRole('table', { name: 'Rest' });
    expect(within(quarterly).getAllByRole('columnheader').map((header) => header.textContent)).toEqual(['Année', 'T1', 'T2', 'T3', 'T4']);
    expect(cell('Rest, Trimestre 1 2026')).toHaveValue('Souvent');
    await user.click(cell('Rest, Trimestre 2 2026'));
    await user.keyboard('jam{Enter}');
    expect(onSave).toHaveBeenCalledWith(rest, '2026-Q2', { value: 0, text: null, notApplicable: false });
  });

  it('records trends and texts with the yearly metrics', async () => {
    const user = userEvent.setup();
    const onSave = renderSection([form, notes]);

    expect(cell('Form, 2025')).toHaveValue('++');
    expect(cell('Form, 2025')).toHaveAttribute('title', 'Much better');
    expect(cell('Notes, 2025')).toHaveValue('Moved to Lisbon');
    expect(cell('Notes, 2025')).toHaveClass('privacy-text', 'life-cell--words');
    // A trend's lone dash is its mark for worse, not no data
    await user.click(cell('Form, 2026'));
    await user.keyboard('-{Tab}');
    expect(onSave).toHaveBeenLastCalledWith(form, '2026', { value: -1, text: null, notApplicable: false });
    await user.click(cell('Form, 2024'));
    await user.keyboard('much worse{Tab}');
    expect(onSave).toHaveBeenLastCalledWith(form, '2024', { value: -2, text: null, notApplicable: false });
    await user.click(cell('Notes, 2026'));
    await user.keyboard('A calm year{Enter}');
    expect(onSave).toHaveBeenLastCalledWith(notes, '2026', { value: null, text: 'A calm year', notApplicable: false });
  });
});

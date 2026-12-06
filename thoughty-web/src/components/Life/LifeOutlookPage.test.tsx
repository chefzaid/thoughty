import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { LifeOutlook, LifeValue } from '../../services/api';
import LifeOutlookPage from './LifeOutlookPage';
import { area, lifeServiceMock, metric, ok, renderLife, t } from './life.test-helpers';

const service = vi.hoisted(() => ({ current: null as unknown }));
vi.mock('../../hooks/useAuthenticatedService', () => ({ useAuthenticatedService: () => service.current }));
vi.mock('../../utils/timeZone', async (importOriginal) => ({ ...await importOriginal<typeof import('../../utils/timeZone')>(), writersTimeZone: () => 'Europe/Paris' }));

const outlook = (overrides: Partial<LifeOutlook>): LifeOutlook => ({ id: 1, year: 2025, areaId: null, hope: 7, intention: null, updatedAt: '', ...overrides });
const value = (metricId: number, period: string, number: number): LifeValue => ({ metricId, period, value: number, text: null, notApplicable: false, counted: false });
let life: ReturnType<typeof lifeServiceMock>;

const page = (path: string) => renderLife(
  <Routes><Route path="/life/outlook" element={<LifeOutlookPage t={t} />} /></Routes>,
  path,
);

describe('LifeOutlookPage', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-03-10T12:00:00'));
    life = lifeServiceMock();
    service.current = life;
    life.areas.mockResolvedValue(ok({ areas: [area({ id: 1, name: 'Work', icon: '💼' }), area({ id: 2, name: 'Health', icon: null }), area({ id: 3, name: 'Old', archived: true })], limit: 50 }));
    life.inputs.mockResolvedValue(ok({ metrics: [metric({ id: 1, areaId: 1 }), metric({ id: 2, areaId: 2 })], logs: [] }));
    life.values.mockImplementation(async (areaId: number) => ok({ values: areaId === 1 ? [value(1, '2025-05', 4), value(1, '2025-06', 4)] : [value(2, '2025-06', 5)] }));
    life.outlooks.mockResolvedValue(ok({
      outlooks: [
        outlook({ id: 1, areaId: null, hope: 6, intention: 'Slow down' }),
        outlook({ id: 2, areaId: 1, hope: 9 }),
        outlook({ id: 3, areaId: 2, hope: null, intention: 'Walk every day' }),
      ],
      limit: 2000,
    }));
    life.events.mockResolvedValue(ok({
      events: [{ id: 1, entryId: 10, date: '2025-06-25', title: 'Promotion', excerpt: '', areaId: 1, impact: 2, photos: [] }],
      limit: 2000,
    }));
    life.set.mockResolvedValue(ok({ outlook: null }));
  });

  afterEach(() => vi.useRealTimers());

  it('shows a past year’s hopes beside its scores, and its achievements and misfortunes', async () => {
    page('/life/outlook?year=2025');
    expect(await screen.findByRole('heading', { level: 2, name: 'Outlook for 2025' })).toBeInTheDocument();
    const form = await screen.findByRole('form', { name: 'Your hopes and intentions for 2025' });
    expect(within(form).getByRole('group', { name: 'Life as a whole' })).toBeInTheDocument();
    expect(within(form).getByRole('group', { name: '💼 Work' })).toBeInTheDocument();
    expect(within(form).queryByRole('group', { name: 'Old (archived)' })).not.toBeInTheDocument();
    expect(within(within(form).getByRole('group', { name: 'Life as a whole' })).getByRole('textbox', { name: 'Intentions' })).toHaveValue('Slow down');

    const table = await screen.findByRole('table', { name: 'How 2025 went' });
    const rows = within(table).getAllByRole('row').slice(1).map((row) => within(row).getAllByRole('cell').map((cell) => cell.textContent));
    expect(rows).toHaveLength(3);
    expect(within(table).getByRole('rowheader', { name: '💼 Work' })).toBeInTheDocument();
    expect(rows[2]).toEqual(['No hope set', expect.stringMatching(/out of 10|No score/), '—', 'Walk every day']);
    expect(rows[1]?.[0]).toBe('9 out of 10');
    expect(rows[1]?.[2]).toMatch(/below the hope$/);
    expect(screen.getByRole('region', { name: 'Achievements of 2025' })).toHaveTextContent('Promotion');
  });

  it('saves only the rows changed, and moves to another year', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    page('/life/outlook?year=2025');
    const form = await screen.findByRole('form', { name: 'Your hopes and intentions for 2025' });
    await user.click(within(form).getByRole('button', { name: 'Save the outlook' }));
    expect(screen.getByText('Nothing changed.', { selector: '[role="status"]' })).toBeInTheDocument();
    expect(life.set).not.toHaveBeenCalled();

    const health = within(form).getByRole('group', { name: 'Health' });
    await user.selectOptions(within(health).getByRole('combobox', { name: 'Hoped score' }), '8');
    const whole = within(form).getByRole('group', { name: 'Life as a whole' });
    await user.clear(within(whole).getByRole('textbox', { name: 'Intentions' }));
    await user.selectOptions(within(whole).getByRole('combobox', { name: 'Hoped score' }), '');
    await user.click(within(form).getByRole('button', { name: 'Save the outlook' }));
    expect(life.set.mock.calls).toEqual([[2025, { areaId: null, hope: null, intention: null }], [2025, { areaId: 2, hope: 8, intention: 'Walk every day' }]]);
    expect(await screen.findByText('The outlook for 2025 is saved.', { selector: '[role="status"]' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Later year' }));
    expect(await screen.findByRole('heading', { level: 2, name: 'Outlook for 2026' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'This year' })).toBeDisabled();
    expect(await screen.findByText('There are no hopes or intentions for 2026.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'How 2026 is going so far' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Later year' }));
    expect(await screen.findByRole('heading', { level: 2, name: 'Outlook for 2027' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /How 2027/ })).not.toBeInTheDocument();
  });

  it('says why a save failed', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    life.set.mockResolvedValue({ error: 'apiError_LIFE_OUTLOOK_LIMIT_REACHED' });
    page('/life/outlook');
    const form = await screen.findByRole('form', { name: 'Your hopes and intentions for 2026' });
    await user.selectOptions(within(within(form).getByRole('group', { name: '💼 Work' })).getByRole('combobox', { name: 'Hoped score' }), '7');
    await user.click(within(form).getByRole('button', { name: 'Save the outlook' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('You have written as many year outlooks as you can.');
  });
});

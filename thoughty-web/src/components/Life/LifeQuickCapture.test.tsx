import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { LifeCheckIn, LifeLog } from '../../services/api';
import LifeQuickCapture from './LifeQuickCapture';
import { area, lifeServiceMock, metric, ok, renderLife, t } from './life.test-helpers';

const service = vi.hoisted(() => ({ current: null as unknown }));
vi.mock('../../hooks/useAuthenticatedService', () => ({ useAuthenticatedService: () => service.current }));
vi.mock('../../utils/timeZone', async (importOriginal) => ({ ...await importOriginal<typeof import('../../utils/timeZone')>(), writersTimeZone: () => 'Europe/Paris' }));

const health = area({ id: 1, name: 'Health' });
const happiness = metric({ id: 6, name: 'Happiness' });
const checkInOf = (changes: Partial<LifeCheckIn> = {}): LifeCheckIn => ({ areas: [health], metrics: [happiness], values: [], links: [], reflections: [], ...changes });
const books = { id: 3, areaId: 1, name: 'Books', icon: null, position: 0, archived: false, itemCount: 0, fields: [] } as unknown as LifeLog;
let life: ReturnType<typeof lifeServiceMock>;

function renderCapture(mode: 'value' | 'item') {
  const onDone = vi.fn();
  const onCancel = vi.fn();
  renderLife(<LifeQuickCapture mode={mode} isLight={false} secondaryButton="" onCancel={onCancel} onDone={onDone} language="en" t={t} />);
  return { onDone, onCancel };
}

describe('LifeQuickCapture', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-05T10:00:00'));
    life = lifeServiceMock();
    service.current = life;
    life.checkIn.mockResolvedValue(ok(checkInOf()));
    life.inputs.mockResolvedValue(ok({ metrics: [happiness], logs: [books, { ...books, id: 4, name: 'Old', archived: true }] }));
    life.areas.mockResolvedValue(ok({ areas: [health], limit: 50 }));
    life.setValue.mockImplementation(async (metricId: number, period: string, input: { value?: number }) => ok({ metricId, period, value: input.value ?? null, text: null, notApplicable: false, counted: false }));
    life.createItem.mockResolvedValue(ok({ id: 9 }));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it('saves a value for a metric’s current period, read as the grids read it, and says where it went', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { onDone, onCancel } = renderCapture('value');

    const select = await screen.findByLabelText('Metric');
    expect(screen.getByRole('group', { name: '🏃 Health' })).toBeInTheDocument();
    expect(select).toHaveDisplayValue('Happiness');
    expect(screen.getByText(/^For December 2026/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Type a value, or n/a when it does not apply.');
    await user.type(screen.getByLabelText('Value'), '9');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(life.setValue).not.toHaveBeenCalled();

    await user.clear(screen.getByLabelText('Value'));
    await user.type(screen.getByLabelText('Value'), '4 | flu');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(life.setValue).toHaveBeenCalledWith(6, '2026-12', { value: 4, marker: 'flu' });
    expect(onDone).toHaveBeenCalledWith('Happiness, December 2026 saved.', expect.objectContaining({ label: 'Open the area', href: '/life/1' }));
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onCancel).toHaveBeenCalled();
  });

  it('saves a log item done today in a tracked log, and asks for its title', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { onDone } = renderCapture('item');

    const select = await screen.findByLabelText('Log');
    expect(select).toHaveDisplayValue('Books');
    expect(screen.queryByRole('option', { name: 'Old' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Give the item a title.');
    await user.type(screen.getByLabelText('Title'), ' Dune ');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(life.createItem).toHaveBeenCalledWith(3, { title: 'Dune', occurredOn: '2026-12-05' });
    expect(onDone).toHaveBeenCalledWith('“Dune” is saved in Books.', expect.objectContaining({ href: '/life/1' }));
  });

  it('says when nothing asks for a value or no log exists yet', async () => {
    life.checkIn.mockResolvedValue(ok(checkInOf({ metrics: [] })));
    life.inputs.mockResolvedValue(ok({ metrics: [], logs: [] }));
    renderCapture('value');
    expect(await screen.findByText(/^No metric asks for a value now\./)).toBeInTheDocument();
    renderCapture('item');
    expect(await screen.findByText(/^No log yet\./)).toBeInTheDocument();
  });
});

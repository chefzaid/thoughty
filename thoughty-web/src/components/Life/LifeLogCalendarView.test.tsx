import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { LifeLogItem } from '../../services/api';
import { t } from './life.test-helpers';
import LifeLogCalendarView from './LifeLogCalendarView';

vi.mock('../../utils/timeZone', async (importOriginal) => ({ ...await importOriginal<typeof import('../../utils/timeZone')>(), writersTimeZone: () => 'Europe/Paris' }));

const item = (id: number, title: string, occurredOn: string | null, endedOn: string | null = null) => ({ id, title, status: 'done', occurredOn, endedOn, values: [] }) as unknown as LifeLogItem;
const items = [item(1, 'Lisbon', '2025-12-08', '2025-12-10'), item(2, 'Dune', '2025-11-20'), item(3, 'Someday', null)];

describe('LifeLogCalendarView', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-01-15T10:00:00'));
  });

  afterEach(() => vi.useRealTimers());

  it('opens on the latest month with an item, puts each on its days, moves by month, and opens an item', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const onEdit = vi.fn();
    render(<LifeLogCalendarView items={items} language="en" onEdit={onEdit} t={t} />);

    const calendar = screen.getByRole('table', { name: 'December 2025' });
    expect(within(calendar).getAllByRole('columnheader').map((header) => header.textContent)).toEqual(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']);
    expect(within(calendar).getAllByRole('button', { name: 'Lisbon' })).toHaveLength(3);
    expect(within(within(calendar).getByRole('cell', { name: 'Tuesday, December 9' })).getByRole('button', { name: 'Lisbon' })).toHaveAttribute('title', 'Done');
    expect(screen.getByText('1 item has no day, so it is not on the calendar.')).toBeInTheDocument();

    await user.click(within(calendar).getAllByRole('button', { name: 'Lisbon' })[0]!);
    expect(onEdit).toHaveBeenCalledWith(items[0]);
    await user.click(screen.getByRole('button', { name: /Earlier month/ }));
    expect(within(screen.getByRole('table', { name: 'November 2025' })).getByRole('button', { name: 'Dune' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'This month' }));
    expect(screen.getByRole('table', { name: 'January 2026' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'This month' })).toBeDisabled();
  });

  it('shows an archived log’s items without opening them', () => {
    render(<LifeLogCalendarView items={items} language="en" onEdit={null} t={t} />);
    expect(screen.queryByRole('button', { name: 'Lisbon' })).not.toBeInTheDocument();
    expect(screen.getAllByText('Lisbon')[0]).toHaveClass('privacy-text');
  });
});

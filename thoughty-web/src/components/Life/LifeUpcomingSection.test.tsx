import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { lifeServiceMock, ok, renderLife, t } from './life.test-helpers';
import LifeUpcomingSection from './LifeUpcomingSection';

const service = vi.hoisted(() => ({ current: null as unknown }));
vi.mock('../../hooks/useAuthenticatedService', () => ({ useAuthenticatedService: () => service.current }));

describe('LifeUpcomingSection', () => {
  let mock: ReturnType<typeof lifeServiceMock>;

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-10T10:00:00'));
    mock = lifeServiceMock();
    service.current = mock;
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it('renders nothing when there are no upcoming planned items', async () => {
    mock.items.mockResolvedValue(ok({ items: [], values: [], upcoming: [] }));
    const { container } = renderLife(<LifeUpcomingSection language="en" onReport={vi.fn()} t={t} />);
    await waitFor(() => expect(mock.items).toHaveBeenCalledWith('2026-12-10'));
    expect(container).toBeEmptyDOMElement();
  });

  it('lists upcoming appointments and check-ups with countdowns and marks them done', async () => {
    mock.items.mockResolvedValue(ok({
      items: [],
      values: [],
      upcoming: [
        { itemId: 14, title: 'Dentist check-up', logId: 8, logName: 'Appointments', logIcon: '🩺', areaId: 2, areaName: 'Health', occurredOn: '2026-12-10', endedOn: null, daysUntil: 0 },
        { itemId: 15, title: 'Blood test', logId: 8, logName: 'Appointments', logIcon: '🩺', areaId: 2, areaName: 'Health', occurredOn: '2026-12-14', endedOn: null, daysUntil: 4 },
      ],
    }));
    mock.updateItem.mockResolvedValue(ok({ id: 14, status: 'done' }));
    const onReport = vi.fn();

    renderLife(<LifeUpcomingSection language="en" onReport={onReport} t={t} />);

    expect(await screen.findByRole('region', { name: 'Upcoming appointments & plans' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Dentist check-up' })).toHaveAttribute('href', '/life/2');
    expect(screen.getByText('Today')).toBeInTheDocument();
    expect(screen.getByText('In 4 days')).toBeInTheDocument();

    vi.useRealTimers();
    await userEvent.click(screen.getAllByRole('button', { name: 'Mark done' })[0]!);
    expect(mock.updateItem).toHaveBeenCalledWith(14, { status: 'done' });
    await waitFor(() => expect(onReport).toHaveBeenCalledWith(null, 'Dentist check-up marked done.'));
  });
});

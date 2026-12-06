import { QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { WritersCalendarSettings } from '../../services/api';
import { createTestQueryClient } from '../../test/queryClient';
import { writersCalendar } from '../../utils/writersCalendar';
import WritersCalendarProvider from './WritersCalendarProvider';
import { useWritersCalendar } from './writersCalendarContext';

const service = vi.hoisted(() => ({ get: vi.fn(), save: vi.fn(), reportDevice: vi.fn() }));
vi.mock('../../hooks/useAuthenticatedService', () => ({ useAuthenticatedService: () => service }));
const device = vi.hoisted(() => ({ timeZone: 'America/New_York' as string | null, weekStart: 'sunday' as 'sunday' | 'monday' | null }));
vi.mock('../../utils/writersCalendar', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../utils/writersCalendar')>()),
  deviceTimeZone: () => device.timeZone,
  deviceWeekStart: () => device.weekStart,
}));

const stored = (changes: Partial<WritersCalendarSettings> = {}): WritersCalendarSettings => ({
  timeZone: null,
  weekStart: null,
  deviceTimeZone: 'America/New_York',
  deviceWeekStart: 'sunday',
  effectiveTimeZone: 'America/New_York',
  effectiveWeekStart: 'sunday',
  ...changes,
});

function Probe() {
  const { calendar, settings, loadFailed, save } = useWritersCalendar();
  return (
    <div>
      <p>{`${calendar.timeZone} ${calendar.weekStart}`}</p>
      <p>{settings ? `chosen ${settings.timeZone ?? 'none'}` : 'unread'}</p>
      {loadFailed && <p>load failed</p>}
      <button type="button" onClick={() => void save({ timeZone: 'Asia/Tokyo', weekStart: 'saturday' })}>save</button>
    </div>
  );
}

function renderProvider() {
  const client = createTestQueryClient();
  const invalidate = vi.spyOn(client, 'invalidateQueries');
  render(
    <QueryClientProvider client={client}>
      <WritersCalendarProvider><Probe /></WritersCalendarProvider>
    </QueryClientProvider>,
  );
  return { invalidate };
}

describe('WritersCalendarProvider', () => {
  beforeEach(() => {
    device.timeZone = 'America/New_York';
    device.weekStart = 'sunday';
  });
  afterEach(() => vi.clearAllMocks());

  it('follows this browser until the writer chooses, and tells the API nothing it already knows', async () => {
    service.get.mockResolvedValue({ data: stored(), error: null });
    const { invalidate } = renderProvider();

    expect(await screen.findByText('chosen none')).toBeInTheDocument();
    expect(screen.getByText('America/New_York sunday')).toBeInTheDocument();
    expect(writersCalendar()).toEqual({ timeZone: 'America/New_York', weekStart: 'sunday' });
    expect(service.reportDevice).not.toHaveBeenCalled();
    // The pages were read with this calendar already
    expect(invalidate).not.toHaveBeenCalled();
  });

  it('reports a browser that reads otherwise, once, and reads every page again when the server moved things for it', async () => {
    service.get.mockResolvedValue({ data: stored({ deviceTimeZone: 'Europe/Paris', deviceWeekStart: 'monday', effectiveTimeZone: 'Europe/Paris', effectiveWeekStart: 'monday' }), error: null });
    service.reportDevice.mockResolvedValue({ data: stored(), error: null });
    const { invalidate } = renderProvider();

    await waitFor(() => expect(service.reportDevice).toHaveBeenCalledWith({ timeZone: 'America/New_York', weekStart: 'sunday' }));
    await waitFor(() => expect(invalidate).toHaveBeenCalled());
    // Only what the server moved: the reminders and Life tracking, never the journal
    const { predicate } = invalidate.mock.calls[0]![0] as { predicate: (query: { queryKey: readonly unknown[] }) => boolean };
    expect(['onThisDayEmail', 'life', 'memoir'].every((root) => predicate({ queryKey: [root] }))).toBe(true);
    expect(predicate({ queryKey: ['app', 'entries'] })).toBe(false);
    expect(service.reportDevice).toHaveBeenCalledTimes(1);
  });

  it('uses the writer’s choice over the browser’s, and saves a new one', async () => {
    service.get.mockResolvedValue({ data: stored({ timeZone: 'Europe/Lisbon', weekStart: 'monday' }), error: null });
    service.save.mockResolvedValue({ data: stored({ timeZone: 'Asia/Tokyo', weekStart: 'saturday' }), error: null });
    const { invalidate } = renderProvider();

    expect(await screen.findByText('Europe/Lisbon monday')).toBeInTheDocument();
    // Read first with this browser's calendar, the pages read again with the writer's
    await waitFor(() => expect(invalidate).toHaveBeenCalledTimes(1));
    await act(async () => screen.getByRole('button', { name: 'save' }).click());
    expect(await screen.findByText('Asia/Tokyo saturday')).toBeInTheDocument();
    expect(service.save).toHaveBeenCalledWith({ timeZone: 'Asia/Tokyo', weekStart: 'saturday' });
    expect(writersCalendar()).toEqual({ timeZone: 'Asia/Tokyo', weekStart: 'saturday' });
    await waitFor(() => expect(invalidate).toHaveBeenCalledTimes(2));
  });

  it('reads only Life tracking again when only the week start differs from the browser’s', async () => {
    service.get.mockResolvedValue({ data: stored({ weekStart: 'monday', effectiveWeekStart: 'monday' }), error: null });
    const { invalidate } = renderProvider();

    expect(await screen.findByText('America/New_York monday')).toBeInTheDocument();
    await waitFor(() => expect(invalidate).toHaveBeenCalledWith({ queryKey: ['life'] }));
    expect(invalidate).toHaveBeenCalledTimes(1);
  });

  it('says when the calendar cannot be read, and keeps the browser’s meanwhile; a browser without a zone reports nothing', async () => {
    device.timeZone = null;
    service.get.mockResolvedValue({ data: null, error: 'writersCalendarLoadFailed' });
    renderProvider();

    expect(await screen.findByText('load failed')).toBeInTheDocument();
    expect(screen.getByText('unread')).toBeInTheDocument();
    expect(screen.getByText('Europe/Paris sunday')).toBeInTheDocument();
    expect(service.reportDevice).not.toHaveBeenCalled();
  });
});

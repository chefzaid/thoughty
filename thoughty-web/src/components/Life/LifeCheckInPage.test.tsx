import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { LifeCheckIn, LifeEntryLink } from '../../services/api';
import LifeCheckInPage from './LifeCheckInPage';
import { area, lifeServiceMock, metric, ok, refused, renderLife, t } from './life.test-helpers';

const service = vi.hoisted(() => ({ current: null as unknown }));
vi.mock('../../hooks/useAuthenticatedService', () => ({ useAuthenticatedService: () => service.current }));
vi.mock('../../utils/timeZone', async (importOriginal) => ({ ...await importOriginal<typeof import('../../utils/timeZone')>(), writersTimeZone: () => 'Europe/Paris' }));

const happiness = metric({ id: 6, name: 'Happiness', frequency: 'month', helpText: '5 = a great month', labels: [{ value: 5, label: 'Excellent' }] });
const sleep = metric({ id: 7, name: 'Sleep', type: 'duration', unit: 'hours', frequency: 'day', minValue: null, maxValue: null, labels: [], startsOn: '2026-01-01' });
const health = area({ id: 1, name: 'Health', diaryId: 4 });
const note: LifeEntryLink = {
  id: 31, entryId: 120, entryDate: '2026-12-01', entryTitle: 'A calm month', metricId: 6, metricName: 'Happiness', frequency: 'month',
  period: '2026-12', logItemId: null, logItemTitle: null, logId: null, logName: null, areaId: 1, areaName: 'Health', areaIcon: '🏃',
};
const checkInOf = (changes: Partial<LifeCheckIn> = {}): LifeCheckIn => ({ areas: [health], metrics: [happiness, sleep], values: [], links: [], reflections: [], ...changes });
let life: ReturnType<typeof lifeServiceMock>;

describe('LifeCheckInPage', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-05T12:00:00'));
    life = lifeServiceMock();
    service.current = life;
    life.checkIn.mockResolvedValue(ok(checkInOf()));
    life.setValue.mockImplementation(async (metricId, period, value) => ok({ metricId, period, text: null, notApplicable: false, value: null, ...value }));
    life.clearValue.mockResolvedValue(ok({ success: true }));
  });

  afterEach(() => vi.useRealTimers());

  it('asks for every value due today and this month, and for last time’s empty ones, saving each from the keyboard', async () => {
    const user = userEvent.setup();
    renderLife(<LifeCheckInPage t={t} />, '/life/check-in');

    expect(await screen.findByRole('heading', { level: 1, name: 'Check-in' })).toBeInTheDocument();
    expect(life.checkIn).toHaveBeenCalledWith('2026-12-05');
    expect(await screen.findByRole('heading', { name: 'Today, December 5, 2026' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'This month, December 2026' })).toBeInTheDocument();
    // Sleep started on 1 January: yesterday is still empty
    const missing = screen.getByRole('region', { name: 'Still empty from last time' });
    const yesterday = within(missing).getByRole('textbox', { name: /Sleep \(hours\).*December 4, 2026/ });
    const today = screen.getByRole('textbox', { name: /Sleep \(hours\).*, December 5, 2026/ });
    const month = screen.getByRole('textbox', { name: /Happiness.*, December 2026/ });
    expect(month).toHaveAccessibleDescription('5 = Excellent — 5 = a great month');

    await user.type(yesterday, '7:30{Enter}');
    await waitFor(() => expect(life.setValue).toHaveBeenCalledWith(7, '2026-12-04', { value: 7.5 }));
    await waitFor(() => expect(today).toHaveFocus());
    // Filled, yesterday stays where it was
    expect(within(missing).getByRole('textbox')).toHaveValue('7:30');

    await user.type(today, 'lots{Enter}');
    expect(await screen.findByRole('alert')).toHaveTextContent('Type a number, n/a when it does not apply, or leave it empty for no data.');
    expect(today).toHaveAttribute('aria-invalid', 'true');
    await user.type(today, '{Escape}');
    expect(today).toHaveValue('');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    await user.type(today, '8{Enter}');
    await waitFor(() => expect(month).toHaveFocus());
    await user.type(month, 'n/a');
    await user.tab();
    await waitFor(() => expect(life.setValue).toHaveBeenLastCalledWith(6, '2026-12', { notApplicable: true }));
    expect(await screen.findByRole('note')).toHaveTextContent('Everything due is filled in.');
  });

  it('writes a note on a value as an entry in the area’s diary, lists it, and unlinks it', async () => {
    const user = userEvent.setup();
    life.entryLinks.mockResolvedValue(ok({ links: [note] }));
    life.createEntry.mockResolvedValue({ success: true, entryId: 121 });
    life.linkEntry.mockResolvedValue(ok({ ...note, id: 32, entryId: 121 }));
    life.unlinkEntry.mockResolvedValue(ok({ success: true }));
    renderLife(<LifeCheckInPage t={t} />, '/life/check-in');

    expect(await screen.findByRole('link', { name: 'A calm month' })).toHaveAttribute('href', '/journal?entry=120');
    await user.click(screen.getByRole('button', { name: 'Add a note on Happiness, December 2026' }));
    const form = screen.getByRole('group', { name: 'A note on Happiness, December 2026' });
    await user.click(within(form).getByRole('button', { name: 'Save the note' }));
    expect(within(form).getByRole('alert')).toHaveTextContent('Write a few words first.');
    await user.type(within(form).getByRole('textbox', { name: 'Note' }), 'Moved house, tired but glad');
    await user.click(within(form).getByRole('button', { name: 'Save the note' }));
    await waitFor(() => expect(life.linkEntry).toHaveBeenCalledWith(6, '2026-12', 121));
    expect(life.createEntry).toHaveBeenCalledWith({ text: 'Moved house, tired but glad', tags: [], date: '2026-12-05', visibility: 'private', format: 'plain', diaryId: 4 });
    await waitFor(() => expect(screen.queryByRole('group', { name: 'A note on Happiness, December 2026' })).not.toBeInTheDocument());

    await user.click(screen.getByRole('button', { name: 'Unlink this note from Happiness · December 2026; the entry stays in your journal' }));
    await waitFor(() => expect(life.unlinkEntry).toHaveBeenCalledWith(31));
    expect(await screen.findByText('Note unlinked; the entry stays in your journal.')).toBeInTheDocument();
  });

  it('keeps a refused note’s text with why, and says when nothing is due or the check-in cannot be read', async () => {
    const user = userEvent.setup();
    life.createEntry.mockResolvedValue({ success: true, entryId: 121 });
    life.linkEntry.mockResolvedValue(refused('apiError_LIFE_ENTRY_LINK_LIMIT_REACHED'));
    const { unmount } = renderLife(<LifeCheckInPage t={t} />, '/life/check-in');
    await user.click(await screen.findByRole('button', { name: 'Add a note on Happiness, December 2026' }));
    await user.type(screen.getByRole('textbox', { name: 'Note' }), 'Busy');
    await user.click(screen.getByRole('button', { name: 'Save the note' }));
    expect(await screen.findByText('A value holds at most 20 notes, and an entry is a note on 20 values at most.')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Note' })).toHaveValue('Busy');
    unmount();

    life.checkIn.mockResolvedValue(ok(checkInOf({ metrics: [] })));
    const nothing = renderLife(<LifeCheckInPage t={t} />, '/life/check-in');
    expect(await screen.findByText(/Nothing is due/)).toBeInTheDocument();
    nothing.unmount();

    life.checkIn.mockResolvedValue(refused('lifeLoadFailed'));
    renderLife(<LifeCheckInPage t={t} />, '/life/check-in');
    life.checkIn.mockResolvedValue(ok(checkInOf()));
    await user.click(await screen.findByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('heading', { name: 'This month, December 2026' })).toBeInTheDocument();
  });

  it('turns the reminder on by email at an hour of the writer’s time zone, and says when devices cannot be reached', async () => {
    const user = userEvent.setup();
    life.saveReminder.mockImplementation(async (changes) => ok({ ...changes, timeZone: 'Europe/Paris', nextSendAt: '2026-12-05T18:00:00.000Z', emailAvailable: true, pushAvailable: false }));
    renderLife(<LifeCheckInPage t={t} />, '/life/check-in');

    const reminder = await screen.findByRole('region', { name: 'Reminder' });
    expect(await within(reminder).findByRole('checkbox', { name: 'On my devices with reminders on' })).toBeDisabled();
    expect(within(reminder).getByText(/turn reminders on for it in Profile/)).toBeInTheDocument();
    await user.click(within(reminder).getByRole('checkbox', { name: 'By email' }));
    expect(life.saveReminder).toHaveBeenCalledWith({ enabled: true, push: false, deliveryHour: 19 });
    expect(within(reminder).getByText(/Times are in your time zone, Europe\/Paris/)).toBeInTheDocument();
    expect(await within(reminder).findByText(/^Next look: Saturday, December 5, 2026/)).toBeInTheDocument();
    await user.selectOptions(within(reminder).getByLabelText('Delivery time'), '8');
    expect(life.saveReminder).toHaveBeenLastCalledWith({ enabled: true, push: false, deliveryHour: 8 });

    life.saveReminder.mockResolvedValue(refused('lifeCheckInReminderSaveFailed'));
    await user.click(within(reminder).getByRole('checkbox', { name: 'By email' }));
    expect(await within(reminder).findByRole('alert')).toHaveTextContent('The check-in reminder could not be saved.');
  });
});

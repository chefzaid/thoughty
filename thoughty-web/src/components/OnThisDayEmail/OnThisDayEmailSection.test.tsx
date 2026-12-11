import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { OnThisDayEmailSettings } from '../../services/api';
import type { Diary } from '../../types';
import { createTestQueryClient } from '../../test/queryClient';
import { getTranslation, type Language } from '../../utils/translations';
import OnThisDayEmailSection from './OnThisDayEmailSection';

const service = vi.hoisted(() => ({ get: vi.fn(), save: vi.fn() }));
vi.mock('../../hooks/useAuthenticatedService', () => ({ useAuthenticatedService: () => service }));
const writer = vi.hoisted(() => ({ current: null as { emailVerified: boolean } | null }));
vi.mock('../../contexts/AuthContext', () => ({ useOptionalAuthUser: () => writer.current }));
vi.mock('../../utils/timeZone', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../utils/timeZone')>()),
  writersTimeZone: () => 'Europe/Paris',
  timeZoneOptions: (current: string) => [...new Set(['America/New_York', 'Europe/Paris', 'UTC', current])].sort(),
}));

const settings = (overrides: Partial<OnThisDayEmailSettings> = {}): OnThisDayEmailSettings => ({
  enabled: false,
  deliveryHour: 8,
  timeZone: 'Europe/Paris',
  diaryId: null,
  nextSendAt: null,
  emailAvailable: true,
  ...overrides,
});
const diaries = [{ id: 4, name: 'Work', icon: '💼' }] as Diary[];

function renderSection(language: Language = 'en', isDark = true) {
  const t = (key: string, params?: Record<string, string | number>) => getTranslation(language, key, params);
  render(
    <QueryClientProvider client={createTestQueryClient()}>
      <OnThisDayEmailSection diaries={diaries} isDark={isDark} language={language} t={t} />
    </QueryClientProvider>,
  );
}

describe('OnThisDayEmailSection', () => {
  beforeEach(() => {
    service.get.mockResolvedValue({ data: settings(), error: null });
    service.save.mockImplementation(async (changes) => ({
      data: settings({ ...changes, nextSendAt: changes.enabled ? '2026-10-28T07:00:00.000Z' : null }),
      error: null,
    }));
  });

  afterEach(() => vi.clearAllMocks());

  it('is off by default and turns on in the writer’s time zone', async () => {
    renderSection();

    const toggle = await screen.findByRole('switch', { name: 'Email me “On this day”' });
    expect(toggle).toHaveAttribute('aria-checked', 'false');
    expect(screen.queryByLabelText('Delivery time')).not.toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'On this day by email' })).toHaveAttribute('id', 'on-this-day-email');

    fireEvent.click(toggle);

    await waitFor(() => expect(service.save).toHaveBeenCalledWith({ enabled: true, deliveryHour: 8, diaryId: null }));
    expect(await screen.findByText('“On this day” emails are on.')).toBeInTheDocument();
    expect(screen.getByRole('switch', { name: 'Email me “On this day”' })).toHaveAttribute('aria-checked', 'true');
    expect(screen.queryByLabelText('Time zone')).not.toBeInTheDocument();
    expect(screen.getByText('Times are in your time zone, Europe/Paris, set in Profile under Time and calendar.')).toBeInTheDocument();
    expect(screen.getByText(/^Next possible email: .*2026/)).toBeInTheDocument();
    expect(screen.getByText(/never more than their title and first 200 characters/)).toBeInTheDocument();
  });

  it('saves the hour and diary as each one changes', async () => {
    service.get.mockResolvedValue({ data: settings({ enabled: true, timeZone: 'America/New_York', nextSendAt: '2026-10-28T08:00:00.000Z' }), error: null });
    renderSection();

    // The hour is read in the writer's zone, and so is the next send
    expect(await screen.findByText(/Times are in your time zone, America\/New York/)).toBeInTheDocument();
    expect(screen.getByText(/^Next possible email: Wednesday, October 28, 2026 at 4:00/)).toBeInTheDocument();
    fireEvent.change(await screen.findByLabelText('Delivery time'), { target: { value: '21' } });
    await waitFor(() => expect(service.save).toHaveBeenLastCalledWith({ enabled: true, deliveryHour: 21, diaryId: null }));
    expect(await screen.findByText('“On this day” email settings saved.')).toBeInTheDocument();


    const diary = screen.getByLabelText('Diary');
    expect(diary).toHaveDisplayValue('All diaries');
    fireEvent.change(diary, { target: { value: '4' } });
    await waitFor(() => expect(service.save).toHaveBeenLastCalledWith(expect.objectContaining({ diaryId: 4 })));
    expect(screen.getByLabelText('Diary')).toHaveDisplayValue('💼 Work');

    fireEvent.change(screen.getByLabelText('Diary'), { target: { value: '' } });
    await waitFor(() => expect(service.save).toHaveBeenLastCalledWith(expect.objectContaining({ diaryId: null })));

    fireEvent.click(screen.getByRole('switch', { name: 'Email me “On this day”' }));
    expect(await screen.findByText('“On this day” emails are off.')).toBeInTheDocument();
    expect(screen.queryByLabelText('Delivery time')).not.toBeInTheDocument();
  });

  it('warns when email cannot reach the writer, and reports failures', async () => {
    service.get.mockResolvedValue({ data: settings({ emailAvailable: false }), error: null });
    service.save.mockResolvedValueOnce({ data: null, error: 'apiError_DIARY_NOT_FOUND' }).mockResolvedValueOnce({ data: null, error: null });
    renderSection('en', false);

    expect(await screen.findByText('Verify your email address to get these emails.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('switch', { name: 'Email me “On this day”' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('This diary could not be found.');
    fireEvent.click(screen.getByRole('switch', { name: 'Email me “On this day”' }));
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('The “On this day” email setting could not be saved.'));
  });

  it('says nothing about it to a verified writer when emails cannot go out for a while', async () => {
    writer.current = { emailVerified: true };
    service.get.mockResolvedValue({ data: settings({ emailAvailable: false }), error: null });
    renderSection();

    expect(await screen.findByRole('switch', { name: 'Email me “On this day”' })).toBeInTheDocument();
    expect(screen.queryByText('Verify your email address to get these emails.')).not.toBeInTheDocument();
    writer.current = null;
  });

  it('says when the setting cannot be loaded', async () => {
    service.get.mockResolvedValue({ data: null, error: 'onThisDayEmailLoadFailed' });
    renderSection('fr');

    expect(screen.getByText('Chargement du réglage de l’e-mail…')).toBeInTheDocument();
    expect(await screen.findByRole('alert')).toHaveTextContent('Le réglage de l’e-mail « Ce jour-là » n’a pas pu être chargé.');
    expect(screen.queryByRole('switch')).not.toBeInTheDocument();
  });
});

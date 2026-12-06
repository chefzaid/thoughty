import { render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { WritersCalendarSettings } from '../../services/api';
import { getTranslation, type Language } from '../../utils/translations';
import { WritersCalendarContext, type WritersCalendarState } from '../WritersCalendar/writersCalendarContext';
import TimeCalendarSection from './TimeCalendarSection';

vi.mock('../../utils/writersCalendar', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../utils/writersCalendar')>()),
  deviceTimeZone: () => 'America/New_York',
  deviceWeekStart: () => 'sunday',
}));
vi.mock('../../utils/timeZone', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../utils/timeZone')>()),
  timeZoneOptions: (current: string) => [...new Set(['America/New_York', 'Asia/Tokyo', 'Europe/Paris', 'UTC', current])].sort(),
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

function renderSection(state: Partial<WritersCalendarState> = {}, language: Language = 'en') {
  const save = vi.fn(async (choice: { timeZone: string | null; weekStart: string | null }) => ({ data: stored(choice as Partial<WritersCalendarSettings>), error: null }));
  const value: WritersCalendarState = { calendar: { timeZone: 'America/New_York', weekStart: 'sunday' }, settings: stored(), loadFailed: false, save, ...state };
  const t = (key: string, params?: Record<string, string | number>) => getTranslation(language, key, params);
  render(
    <WritersCalendarContext.Provider value={value}>
      <TimeCalendarSection isDark language={language} t={t} />
    </WritersCalendarContext.Provider>,
  );
  return { save: (state.save as typeof save | undefined) ?? save };
}

describe('TimeCalendarSection', () => {
  afterEach(() => vi.clearAllMocks());

  it('follows this device until the writer chooses, and saves a zone searched for and a first day', async () => {
    const user = userEvent.setup();
    const { save } = renderSection();

    const section = screen.getByRole('region', { name: 'Time and calendar' });
    expect(section).toHaveAttribute('id', 'profile-time-calendar');
    expect(screen.getByRole('radio', { name: 'This device’s time zone (America/New York)' })).toBeChecked();
    expect(screen.queryByLabelText('Search time zones')).not.toBeInTheDocument();
    const week = screen.getByLabelText('Week starts on');
    expect(week).toHaveDisplayValue('This device’s first day (Sunday)');
    expect(week).toHaveAccessibleDescription(/moves each weekly Life tracking value/);
    expect(screen.getByText('In use: America/New York, weeks from Sunday.')).toBeInTheDocument();

    await user.click(screen.getByRole('radio', { name: 'Another time zone' }));
    const search = screen.getByRole('combobox', { name: 'Search time zones' });
    await user.type(search, 'asia/tokyo');
    await user.selectOptions(week, 'Monday');
    await user.click(screen.getByRole('button', { name: 'Save time and calendar' }));

    expect(save).toHaveBeenCalledWith({ timeZone: 'Asia/Tokyo', weekStart: 'monday' });
    expect(await screen.findByRole('status')).toHaveTextContent('Time and calendar saved.');
  });

  it('asks for a zone from the list, and goes back to the device with null', async () => {
    const user = userEvent.setup();
    const { save } = renderSection({ settings: stored({ timeZone: 'Asia/Tokyo', weekStart: 'saturday' }) });

    expect(screen.getByRole('radio', { name: 'Another time zone' })).toBeChecked();
    const search = screen.getByRole('combobox', { name: 'Search time zones' });
    expect(search).toHaveValue('Asia/Tokyo');
    expect(screen.getByLabelText('Week starts on')).toHaveDisplayValue('Saturday');
    expect(screen.getByText('In use: Asia/Tokyo, weeks from Saturday.')).toBeInTheDocument();

    await user.clear(search);
    await user.type(search, 'Atlantis');
    await user.click(screen.getByRole('button', { name: 'Save time and calendar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Pick a time zone from the list.');
    expect(search).toHaveAttribute('aria-invalid', 'true');
    expect(save).not.toHaveBeenCalled();

    await user.click(screen.getByRole('radio', { name: 'This device’s time zone (America/New York)' }));
    await user.selectOptions(screen.getByLabelText('Week starts on'), '');
    await user.click(screen.getByRole('button', { name: 'Save time and calendar' }));
    expect(save).toHaveBeenCalledWith({ timeZone: null, weekStart: null });
  });

  it('still says it saved once the saved choice comes back and the form starts again from it', async () => {
    const user = userEvent.setup();
    function Saving() {
      const [settings, setSettings] = useState(stored());
      const save = async (choice: { timeZone: string | null; weekStart: string | null }) => {
        const saved = stored(choice as Partial<WritersCalendarSettings>);
        setSettings(saved);
        return { data: saved, error: null };
      };
      const value: WritersCalendarState = { calendar: { timeZone: 'America/New_York', weekStart: 'sunday' }, settings, loadFailed: false, save };
      return (
        <WritersCalendarContext.Provider value={value}>
          <TimeCalendarSection isDark={false} language="en" t={(key, params) => getTranslation('en', key, params)} />
        </WritersCalendarContext.Provider>
      );
    }
    render(<Saving />);
    await user.selectOptions(screen.getByLabelText('Week starts on'), 'Saturday');
    await user.click(screen.getByRole('button', { name: 'Save time and calendar' }));
    expect(await screen.findByRole('status')).toHaveTextContent('Time and calendar saved.');
    expect(screen.getByText('In use: America/New York, weeks from Saturday.')).toBeInTheDocument();
  });

  it('says when saving fails, and when the calendar cannot be read, in French and Spanish', async () => {
    const user = userEvent.setup();
    const save = vi.fn(async () => ({ data: null, error: 'apiError_VALIDATION_FAILED' }));
    renderSection({ save: save as unknown as WritersCalendarState['save'] }, 'fr');
    expect(screen.getByRole('region', { name: 'Heure et calendrier' })).toBeInTheDocument();
    expect(screen.getByLabelText('La semaine commence le')).toHaveDisplayValue('Le premier jour de cet appareil (dimanche)');
    await user.click(screen.getByRole('button', { name: 'Enregistrer l’heure et le calendrier' }));
    await waitFor(() => expect(screen.getByRole('alert')).not.toBeEmptyDOMElement());

    renderSection({ settings: null, loadFailed: true }, 'es');
    expect(screen.getByRole('region', { name: 'Hora y calendario' })).toBeInTheDocument();
    expect(screen.getByText('No se pudieron cargar tu zona horaria y tu inicio de semana.')).toBeInTheDocument();
  });
});

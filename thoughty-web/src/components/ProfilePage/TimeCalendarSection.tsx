import { useId, useMemo, useState, type FormEvent } from 'react';

import type { WritersCalendarSettings } from '../../services/api';
import type { TranslationFunction } from '../../types';
import { weekdayName } from '../../utils/calendarNames';
import { timeZoneOptions } from '../../utils/timeZone';
import type { Language } from '../../utils/translations';
import {
  DEFAULT_TIME_ZONE,
  DEFAULT_WEEK_START,
  deviceTimeZone,
  deviceWeekStart,
  isWeekStart,
  WEEK_STARTS,
  type WeekStart,
} from '../../utils/writersCalendar';
import { useWritersCalendar } from '../WritersCalendar/writersCalendarContext';
import './TimeCalendarSection.css';

/** `weekdayName` numbers days from Sunday (0). */
const WEEKDAY_NUMBER: Readonly<Record<WeekStart, number>> = { monday: 1, sunday: 0, saturday: 6 };

const zoneName = (zone: string) => zone.replaceAll('_', ' ');

interface TimeCalendarSectionProps {
  readonly isDark: boolean;
  readonly language: Language;
  readonly t: TranslationFunction;
}

interface TimeCalendarFormProps extends TimeCalendarSectionProps {
  readonly settings: WritersCalendarSettings;
  /** Says the calendar was saved; kept by the section, since a save starts the form again from what is saved. */
  readonly onSaved: () => void;
}

/** The form, started from what is saved (the section gives it a new key when that changes). */
function TimeCalendarForm({ settings, isDark, language, t, onSaved }: TimeCalendarFormProps) {
  const { save } = useWritersCalendar();
  const id = useId();
  const theme = isDark ? 'dark' : 'light';
  const device = { timeZone: deviceTimeZone() ?? DEFAULT_TIME_ZONE, weekStart: deviceWeekStart() ?? DEFAULT_WEEK_START };
  const [following, setFollowing] = useState(settings.timeZone === null);
  const [zone, setZone] = useState(settings.timeZone ?? '');
  const [weekStart, setWeekStart] = useState<WeekStart | ''>(settings.weekStart ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const zones = useMemo(() => timeZoneOptions(settings.timeZone ?? device.timeZone), [settings.timeZone, device.timeZone]);
  const dayName = (day: WeekStart) => weekdayName(WEEKDAY_NUMBER[day], language);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const chosen = following ? null : zones.find((option) => option.toLowerCase() === zone.trim().replaceAll(' ', '_').toLowerCase()) ?? null;
    if (!following && chosen === null) {
      setError(t('writersCalendarZoneUnknown'));
      return;
    }
    setSaving(true);
    setError('');
    const result = await save({ timeZone: chosen, weekStart: weekStart || null });
    setSaving(false);
    if (result.data) onSaved();
    else setError(t(result.error ?? 'writersCalendarSaveFailed'));
  };

  return (
    <form className="time-calendar-form" onSubmit={(event) => void submit(event)} noValidate>
      <fieldset className="time-calendar-zone" disabled={saving}>
        <legend className="setting-label">{t('writersCalendarTimeZone')}</legend>
        <label className="time-calendar-choice">
          <input type="radio" name={`${id}-zone-mode`} checked={following} onChange={() => setFollowing(true)} />
          {t('writersCalendarFollowDevice', { zone: zoneName(device.timeZone) })}
        </label>
        <label className="time-calendar-choice">
          <input type="radio" name={`${id}-zone-mode`} checked={!following} onChange={() => setFollowing(false)} />
          {t('writersCalendarChooseZone')}
        </label>
        {!following && (
          <div className="time-calendar-search">
            <label className="setting-label" htmlFor={`${id}-zone`}>{t('writersCalendarZoneSearch')}</label>
            <input
              id={`${id}-zone`}
              type="text"
              list={`${id}-zones`}
              autoComplete="off"
              spellCheck={false}
              className={`setting-input ${theme}`}
              value={zone}
              aria-describedby={`${id}-zone-hint`}
              aria-invalid={error === t('writersCalendarZoneUnknown') || undefined}
              onChange={(event) => setZone(event.target.value)}
            />
            <datalist id={`${id}-zones`}>
              {zones.map((option) => <option key={option} value={option}>{zoneName(option)}</option>)}
            </datalist>
            <span id={`${id}-zone-hint`} className="setting-description">{t('writersCalendarZoneHint')}</span>
          </div>
        )}
      </fieldset>
      <div className="time-calendar-week">
        <label className="setting-label" htmlFor={`${id}-week`}>{t('writersCalendarWeekStart')}</label>
        <select
          id={`${id}-week`}
          className={`setting-select ${theme}`}
          value={weekStart}
          disabled={saving}
          aria-describedby={`${id}-week-note`}
          onChange={(event) => setWeekStart(isWeekStart(event.target.value) ? event.target.value : '')}
        >
          <option value="">{t('writersCalendarWeekStartDevice', { day: dayName(device.weekStart) })}</option>
          {WEEK_STARTS.map((day) => <option key={day} value={day}>{dayName(day)}</option>)}
        </select>
        <span id={`${id}-week-note`} className="setting-description">{t('writersCalendarWeeksNote')}</span>
      </div>
      <p className="time-calendar-muted">
        {t('writersCalendarInUse', { zone: zoneName(settings.timeZone ?? device.timeZone), day: dayName(settings.weekStart ?? device.weekStart) })}
      </p>
      {error && <p className="time-calendar-error" role="alert">{error}</p>}
      <button type="submit" className="time-calendar-save" disabled={saving}>{t('writersCalendarSave')}</button>
    </form>
  );
}

/**
 * Profile › Time and calendar (ADR 0030): the time zone and the first day of the week, each this device's unless the
 * writer chooses one. The journal's today, Life tracking's weeks and check-in, writing goals and every reminder follow
 * them. Saved on its own, apart from the profile's other settings.
 */
function TimeCalendarSection({ isDark, language, t }: TimeCalendarSectionProps) {
  const { settings, loadFailed } = useWritersCalendar();
  const titleId = useId();
  const [status, setStatus] = useState('');
  return (
    <section id="profile-time-calendar" className={`profile-section time-calendar ${isDark ? 'dark' : 'light'}`} aria-labelledby={titleId}>
      <div className="section-header">
        <span className="codicon codicon-calendar section-icon" aria-hidden="true" />
        <h2 id={titleId} className="section-title">{t('writersCalendarTitle')}</h2>
      </div>
      <div className="section-content">
        <p className="time-calendar-muted">{t('writersCalendarIntro')}</p>
        {loadFailed && <p className="time-calendar-error" role="alert">{t('writersCalendarLoadFailed')}</p>}
        {settings && <p className="sr-only" role="status" aria-live="polite">{status}</p>}
        {settings && (
          <TimeCalendarForm
            key={`${settings.timeZone} ${settings.weekStart}`}
            settings={settings}
            isDark={isDark}
            language={language}
            t={t}
            onSaved={() => setStatus(t('writersCalendarSaved'))}
          />
        )}
      </div>
    </section>
  );
}

export default TimeCalendarSection;

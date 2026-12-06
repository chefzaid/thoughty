import { useId, useMemo, useState } from 'react';

import type { LifeCheckInReminder, LifeCheckInReminderChanges } from '../../services/api';
import type { TranslationFunction } from '../../types';
import { browserTimeZone, DELIVERY_HOURS, formatDeliveryHour, timeZoneOptions } from '../../utils/timeZone';
import type { Language } from '../../utils/translations';
import { useLifeCheckInReminder } from './useLifeLinks';

/** The settings a save sends: what is stored, with the browser's zone until one is saved. */
const toChanges = (setting: LifeCheckInReminder): LifeCheckInReminderChanges => ({
  enabled: setting.enabled,
  push: setting.push,
  deliveryHour: setting.deliveryHour,
  timeZone: setting.timeZone ?? browserTimeZone(),
});

interface LifeCheckInReminderSectionProps {
  readonly language: Language;
  readonly t: TranslationFunction;
}

/**
 * The check-in reminder (ADR 0029 › Links and check-ins): by email, on the writer's devices with reminders on, or both, at
 * a local hour, only on days a tracked period ends without its values. Each change is saved at once.
 */
function LifeCheckInReminderSection({ language, t }: LifeCheckInReminderSectionProps) {
  const { setting, save } = useLifeCheckInReminder();
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const id = useId();
  const current = setting.data ? toChanges(setting.data) : null;
  const zones = useMemo(() => timeZoneOptions(current?.timeZone ?? browserTimeZone()), [current?.timeZone]);

  const apply = async (changes: Partial<LifeCheckInReminderChanges>) => {
    if (!current || saving) return;
    setSaving(true);
    setError('');
    const result = await save({ ...current, ...changes });
    setSaving(false);
    if (!result.data) {
      setError(t(result.error ?? 'lifeCheckInReminderSaveFailed'));
      return;
    }
    setStatus(t(result.data.enabled || result.data.push ? 'lifeCheckInReminderOn' : 'lifeCheckInReminderOff'));
  };

  const next = setting.data?.nextSendAt && current
    ? new Intl.DateTimeFormat(language, { dateStyle: 'full', timeStyle: 'short', timeZone: current.timeZone }).format(new Date(setting.data.nextSendAt))
    : null;

  return (
    <section className="life-section" aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`} className="life-section-title">{t('lifeCheckInReminder')}</h2>
      <p className="life-muted">{t('lifeCheckInReminderHelp')}</p>
      <p className="sr-only" role="status" aria-live="polite">{status}</p>
      {error && <p className="life-error" role="alert">{error}</p>}
      {setting.isError && <p className="life-error" role="alert">{t('lifeCheckInReminderLoadFailed')}</p>}
      {setting.data && current && (
        <div className="life-checkin-reminder">
          <label className="life-check">
            <input type="checkbox" checked={current.enabled} disabled={saving || (!current.enabled && !setting.data.emailAvailable)} onChange={(event) => void apply({ enabled: event.target.checked })} />
            <span>{t('lifeCheckInReminderEmail')}</span>
          </label>
          {!setting.data.emailAvailable && <p className="life-muted">{t('optInEmailUnavailable')}</p>}
          <label className="life-check">
            <input type="checkbox" checked={current.push} disabled={saving || (!current.push && !setting.data.pushAvailable)} onChange={(event) => void apply({ push: event.target.checked })} />
            <span>{t('lifeCheckInReminderPush')}</span>
          </label>
          {!setting.data.pushAvailable && <p className="life-muted">{t('lifeCheckInReminderPushUnavailable')}</p>}
          {(current.enabled || current.push) && (
            <div className="life-form-grid">
              <label className="life-field" htmlFor={`${id}-hour`}>
                <span>{t('optInEmailHour')}</span>
                <select id={`${id}-hour`} className="life-input" value={current.deliveryHour} disabled={saving} onChange={(event) => void apply({ deliveryHour: Number(event.target.value) })}>
                  {DELIVERY_HOURS.map((hour) => <option key={hour} value={hour}>{formatDeliveryHour(hour, language)}</option>)}
                </select>
              </label>
              <label className="life-field" htmlFor={`${id}-zone`}>
                <span>{t('optInEmailTimeZone')}</span>
                <select id={`${id}-zone`} className="life-input" value={current.timeZone} disabled={saving} onChange={(event) => void apply({ timeZone: event.target.value })}>
                  {zones.map((zone) => <option key={zone} value={zone}>{zone.replaceAll('_', ' ')}</option>)}
                </select>
              </label>
            </div>
          )}
          {next && <p className="life-muted">{t('lifeCheckInReminderNext', { date: next })}</p>}
        </div>
      )}
    </section>
  );
}

export default LifeCheckInReminderSection;

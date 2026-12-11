import { useId, useState } from 'react';

import type { LifeCheckInReminder, LifeCheckInReminderChanges } from '../../services/api';
import type { TranslationFunction } from '../../types';
import { DELIVERY_HOURS, formatDeliveryHour } from '../../utils/timeZone';
import type { Language } from '../../utils/translations';
import { useLifeCheckInReminder } from './useLifeLinks';
import { useNeedsVerifiedEmail } from '../OptInEmail/useNeedsVerifiedEmail';

/** The settings a save sends: what is stored. */
const toChanges = (setting: LifeCheckInReminder): LifeCheckInReminderChanges => ({
  enabled: setting.enabled,
  push: setting.push,
  deliveryHour: setting.deliveryHour,
});

interface LifeCheckInReminderSectionProps {
  readonly language: Language;
  readonly t: TranslationFunction;
}

/**
 * The check-in reminder (ADR 0029 › Links and check-ins): by email, on the writer's devices with reminders on, or both, at
 * an hour of the writer's time zone (Profile › Time and calendar; ADR 0030), only on days a tracked period ends without
 * its values. Each change is saved at once.
 */
function LifeCheckInReminderSection({ language, t }: LifeCheckInReminderSectionProps) {
  const { setting, save } = useLifeCheckInReminder();
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const id = useId();
  const current = setting.data ? toChanges(setting.data) : null;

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

  const next = setting.data?.nextSendAt
    ? new Intl.DateTimeFormat(language, { dateStyle: 'full', timeStyle: 'short', timeZone: setting.data.timeZone }).format(new Date(setting.data.nextSendAt))
    : null;

  const needsVerifiedEmail = useNeedsVerifiedEmail();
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
            <input type="checkbox" checked={current.enabled} disabled={saving || (!current.enabled && !setting.data.emailAvailable && needsVerifiedEmail)} onChange={(event) => void apply({ enabled: event.target.checked })} />
            <span>{t('lifeCheckInReminderEmail')}</span>
          </label>
          {!setting.data.emailAvailable && needsVerifiedEmail && <p className="life-muted">{t('optInEmailUnavailable')}</p>}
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
            </div>
          )}
          {(current.enabled || current.push) && <p className="life-muted">{t('reminderTimeZoneNote', { zone: setting.data.timeZone.replaceAll('_', ' ') })}</p>}
          {next && <p className="life-muted">{t('lifeCheckInReminderNext', { date: next })}</p>}
        </div>
      )}
    </section>
  );
}

export default LifeCheckInReminderSection;

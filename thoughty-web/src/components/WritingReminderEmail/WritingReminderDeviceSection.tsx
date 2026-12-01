import { useState } from 'react';

import type { PushDevice } from '../../services/api';
import type { TranslationFunction } from '../../types';
import type { Language } from '../../utils/translations';
import { formatSessionDate } from '../ProfilePage/formatSessionDate';
import SettingSwitch from '../ProfilePage/SettingSwitch';
import { usePushDevices } from './usePushDevices';
import '../OptInEmail/OptInEmailSection.css';
import './WritingReminderDeviceSection.css';

interface WritingReminderDeviceSectionProps {
  readonly isDark: boolean;
  readonly language: Language;
  readonly t: TranslationFunction;
}

function deviceName(device: PushDevice, t: TranslationFunction): string {
  return t('writingReminderPushDevice', {
    browser: device.browser ?? t('writingReminderPushUnknownBrowser'),
    system: device.system ?? t('writingReminderPushUnknownSystem'),
  });
}

/**
 * Profile › Writing reminder on your devices: the writing reminder as a notification on this browser (web push),
 * on the email's schedule, turned on and off here, and the writer's devices that have it, each with a way to
 * remove it. The browser asks for notification permission only when the writer turns it on.
 */
function WritingReminderDeviceSection({ isDark, language, t }: WritingReminderDeviceSectionProps) {
  const { devices, support, thisDevice, turnOn, turnOff, remove } = usePushDevices();
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const theme = isDark ? 'dark' : 'light';
  const available = devices.data?.available === true;
  const list = devices.data?.devices ?? [];

  const run = async (action: () => Promise<{ ok: true } | { ok: false; error: string }>, done: string) => {
    setBusy(true);
    setError('');
    setStatus('');
    const result = await action();
    setBusy(false);
    if (result.ok) setStatus(done);
    else setError(t(result.error));
  };

  const toggle = (on: boolean) => {
    if (busy) return;
    void (on
      ? run(turnOn, t('writingReminderPushTurnedOn'))
      : run(turnOff, t('writingReminderPushTurnedOff')));
  };

  return (
    <section id="writing-reminder-device" className={`profile-section opt-in-email writing-reminder-device ${theme}`} aria-labelledby="writing-reminder-device-title">
      <div className="section-header">
        <span className="codicon codicon-bell section-icon" aria-hidden="true" />
        <h2 id="writing-reminder-device-title" className="section-title">{t('writingReminderPushTitle')}</h2>
      </div>
      <div className="section-content">
        <p className="opt-in-email-muted">{t('writingReminderPushIntro')}</p>
        <p className="sr-only" role="status" aria-live="polite">{status}</p>
        {error && <p className="opt-in-email-error" role="alert">{error}</p>}

        {devices.isLoading && <p className="opt-in-email-muted">{t('optInEmailLoading')}</p>}
        {devices.isError && <p className="opt-in-email-error" role="alert">{t('writingReminderPushLoadFailed')}</p>}
        {devices.data && !available && <p className="opt-in-email-notice">{t('writingReminderPushUnavailable')}</p>}
        {available && support.state === 'unsupported' && <p className="opt-in-email-notice">{t('writingReminderPushUnsupported')}</p>}
        {available && support.state === 'supported' && (
          <SettingSwitch
            name="writingReminderPush"
            label={t('writingReminderPushEnable')}
            description={t('writingReminderPushEnableDescription')}
            enabled={thisDevice !== null}
            handleChange={({ target }) => toggle(target.value === 'true')}
          />
        )}

        {list.length > 0 && (
          <>
            <h3 id="writing-reminder-devices-title" className="writing-reminder-devices-title">{t('writingReminderPushDevices')}</h3>
            <ul className="writing-reminder-devices" aria-labelledby="writing-reminder-devices-title">
              {list.map((device) => {
                const name = deviceName(device, t);
                const added = formatSessionDate(device.createdAt, language);
                return (
                  <li key={device.id} className="writing-reminder-device-item">
                    <div className="writing-reminder-device-text">
                      <p className="writing-reminder-device-name">
                        {name}
                        {device.id === thisDevice?.id && <span className="writing-reminder-device-badge">{t('writingReminderPushThisDevice')}</span>}
                      </p>
                      <p className="opt-in-email-muted">{t('writingReminderPushAdded', { date: added })}</p>
                    </div>
                    <button
                      type="button"
                      className="writing-reminder-device-remove"
                      disabled={busy}
                      aria-label={t('writingReminderPushRemoveLabel', { device: name, date: added })}
                      onClick={() => void run(
                        () => (device.id === thisDevice?.id ? turnOff() : remove(device.id)),
                        t('writingReminderPushRemoved', { device: name }),
                      )}
                    >
                      {t('writingReminderPushRemove')}
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        )}
        {available && <p className="opt-in-email-muted">{t('writingReminderPushPrivacy')}</p>}
      </div>
    </section>
  );
}

export default WritingReminderDeviceSection;

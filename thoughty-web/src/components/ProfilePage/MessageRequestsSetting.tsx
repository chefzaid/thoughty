import { useEffect, useState } from 'react';

import { useAuthenticatedService } from '../../hooks/useAuthenticatedService';
import { createMessagesService } from '../../services/api';
import SettingSwitch from './SettingSwitch';
import type { TranslationFunction } from './types';

interface MessageRequestsSettingProps {
  readonly t: TranslationFunction;
}

/**
 * Message requests (Profile › Public entries), beside Followers by approval: off unless the writer turns it on,
 * saved as soon as it is switched, apart from the Profile form.
 */
function MessageRequestsSetting({ t }: MessageRequestsSettingProps) {
  const service = useAuthenticatedService(createMessagesService);
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;
    void service.requestSetting().then(({ data }) => {
      if (!active) return;
      setEnabled(data ? data.enabled : null);
      setLoadError(!data);
    });
    return () => {
      active = false;
    };
  }, [service]);

  const toggle = async () => {
    if (enabled === null || saving) return;
    setSaving(true);
    setSaveError(false);
    const { data } = await service.setRequestSetting(!enabled);
    setSaving(false);
    if (!data) {
      setSaveError(true);
      return;
    }
    setEnabled(data.enabled);
    setNotice(t(data.enabled ? 'messageRequestsTurnedOn' : 'messageRequestsTurnedOff'));
  };

  return (
    <>
      {enabled !== null && (
        <SettingSwitch
          name="messageRequests"
          label={t('messageRequestsSetting')}
          description={t('messageRequestsSettingDescription')}
          enabled={enabled}
          handleChange={() => void toggle()}
        />
      )}
      {loadError && <div className="password-error" role="alert">{t('messageRequestsSettingLoadError')}</div>}
      {saveError && <div className="password-error" role="alert">{t('messageRequestsSettingSaveError')}</div>}
      <p className="sr-only" role="status" aria-live="polite">{notice}</p>
    </>
  );
}

export default MessageRequestsSetting;

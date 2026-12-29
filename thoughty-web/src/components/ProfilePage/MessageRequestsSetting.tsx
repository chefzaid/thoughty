import { useCallback } from 'react';

import { useAuthenticatedService } from '../../hooks/useAuthenticatedService';
import { createMessagesService } from '../../services/api';
import SettingSwitch from './SettingSwitch';
import type { TranslationFunction } from './types';
import { useImmediateToggleSetting } from './useImmediateToggleSetting';

interface MessageRequestsSettingProps {
  readonly t: TranslationFunction;
}

/**
 * Message requests (Profile › Public entries), beside Followers by approval: off unless the writer turns it on,
 * saved as soon as it is switched, apart from the Profile form.
 */
function MessageRequestsSetting({ t }: MessageRequestsSettingProps) {
  const service = useAuthenticatedService(createMessagesService);
  const load = useCallback(async () => (await service.requestSetting()).data?.enabled ?? null, [service]);
  const { state: enabled, loadError, saving, saveError, notice, commit } = useImmediateToggleSetting({ load });

  const toggle = async () => {
    if (enabled === null || saving) return;
    await commit(
      async () => (await service.setRequestSetting(!enabled)).data ?? null,
      (data) => ({
        nextState: data.enabled,
        notice: t(data.enabled ? 'messageRequestsTurnedOn' : 'messageRequestsTurnedOff'),
      }),
    );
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

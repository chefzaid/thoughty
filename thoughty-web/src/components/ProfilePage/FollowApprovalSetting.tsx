import { useCallback, useState } from 'react';

import { useFeedService } from '../../hooks/useFeedService';
import { pluralPhrase } from '../../utils/pluralPhrase';
import type { Language } from '../../utils/translations';
import ConfirmModal from '../ConfirmModal/ConfirmModal';
import SettingSwitch from './SettingSwitch';
import type { TranslationFunction } from './types';
import { useImmediateToggleSetting } from './useImmediateToggleSetting';

interface FollowApprovalSettingProps {
  readonly isDark: boolean;
  readonly language: Language;
  readonly t: TranslationFunction;
}

interface ApprovalState {
  readonly required: boolean;
  /** Requests still waiting, which turning it off approves. */
  readonly waiting: number;
}

/**
 * Followers by approval (Profile › Public entries): saved as soon as it is switched, apart from the Profile form.
 * Turning it off with requests still waiting asks first, since they are then approved.
 */
function FollowApprovalSetting({ isDark, language, t }: FollowApprovalSettingProps) {
  const feedService = useFeedService();
  const [confirmingOff, setConfirmingOff] = useState(false);

  const load = useCallback(async (): Promise<ApprovalState | null> => {
    const { data } = await feedService.fetchFollows();
    return data ? { required: data.approvalRequired, waiting: data.requests?.length ?? 0 } : null;
  }, [feedService]);
  const { state, loadError, saving, saveError, notice, commit } = useImmediateToggleSetting({ load });

  const save = async (required: boolean) => {
    setConfirmingOff(false);
    await commit(
      async () => (await feedService.setFollowApproval(required)).data ?? null,
      (data, previous) => {
        let nextNotice = t('followApprovalTurnedOff');
        if (data.required) nextNotice = t('followApprovalTurnedOn');
        else if (data.approved > 0) nextNotice = pluralPhrase(t, 'followApprovalApproved', data.approved, language);
        return {
          nextState: { required: data.required, waiting: data.required ? previous?.waiting ?? 0 : 0 },
          notice: nextNotice,
        };
      },
    );
  };

  const toggle = () => {
    if (!state || saving) return;
    if (state.required && state.waiting > 0) setConfirmingOff(true);
    else void save(!state.required);
  };

  return (
    <>
      {state && (
        <SettingSwitch
          name="followersByApproval"
          label={t('followersByApproval')}
          description={t('followersByApprovalDescription')}
          enabled={state.required}
          handleChange={toggle}
        />
      )}
      {loadError && <div className="password-error" role="alert">{t('followApprovalLoadError')}</div>}
      {saveError && <div className="password-error" role="alert">{t('followApprovalSaveError')}</div>}
      <p className="sr-only" role="status" aria-live="polite">{notice}</p>
      <ConfirmModal
        isOpen={confirmingOff}
        onClose={() => setConfirmingOff(false)}
        onConfirm={() => void save(false)}
        title={t('followApprovalOffTitle')}
        message={pluralPhrase(t, 'followApprovalOffMessage', state?.waiting ?? 0, language)}
        confirmLabel={t('followApprovalOffConfirm')}
        theme={isDark ? 'dark' : 'light'}
        t={t}
      />
    </>
  );
}

export default FollowApprovalSetting;

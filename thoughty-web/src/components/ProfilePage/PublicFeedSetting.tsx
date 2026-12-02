import { useEffect, useState } from 'react';

import { useFeedService } from '../../hooks/useFeedService';
import { pluralPhrase } from '../../utils/pluralPhrase';
import type { Language } from '../../utils/translations';
import ConfirmModal from '../ConfirmModal/ConfirmModal';
import { useFeedParticipation } from '../FeedParticipation/feedParticipation';
import SettingSwitch from './SettingSwitch';
import HelpArticleLink from '../HelpCentre/HelpArticleLink';
import type { TranslationFunction } from './types';

interface PublicFeedSettingProps {
  readonly isDark: boolean;
  readonly language: Language;
  readonly t: TranslationFunction;
}

/**
 * Share in the public feed (Profile › Public entries, ADR 0028): on for every account until turned off, saved as soon
 * as it is switched, apart from the Profile form. Turning it off asks first, since every public entry becomes private
 * and turning it back on makes none public again. The rest of the app follows what it saves.
 */
function PublicFeedSetting({ isDark, language, t }: PublicFeedSettingProps) {
  const feedService = useFeedService();
  const { update } = useFeedParticipation();
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [confirmingOff, setConfirmingOff] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;
    void feedService.fetchFeedParticipation().then(({ data }) => {
      if (!active) return;
      setEnabled(data ? data.enabled : null);
      setLoadError(!data);
      if (data) update(data);
    });
    return () => {
      active = false;
    };
  }, [feedService, update]);

  const save = async (next: boolean) => {
    setConfirmingOff(false);
    setSaving(true);
    setSaveError(false);
    const { data } = await feedService.setFeedParticipation(next);
    setSaving(false);
    if (!data) {
      setSaveError(true);
      return;
    }
    setEnabled(data.enabled);
    update(data);
    if (data.enabled) setNotice(t('publicFeedTurnedOn'));
    else if (data.madePrivate > 0) setNotice(pluralPhrase(t, 'publicFeedMadePrivate', data.madePrivate, language));
    else setNotice(t('publicFeedTurnedOff'));
  };

  const toggle = () => {
    if (enabled === null || saving) return;
    if (enabled) setConfirmingOff(true);
    else void save(true);
  };

  return (
    <>
      {enabled !== null && (
        <SettingSwitch
          name="publicFeed"
          label={t('publicFeedSetting')}
          description={t('publicFeedSettingDescription')}
          enabled={enabled}
          handleChange={toggle}
        />
      )}
      {enabled !== null && (
        <p className="setting-description">
          <HelpArticleLink category="sharing-and-social" article="the-feed">{t('helpLinkPublicFeed')}</HelpArticleLink>
        </p>
      )}
      {loadError && <div className="password-error" role="alert">{t('publicFeedLoadError')}</div>}
      {saveError && <div className="password-error" role="alert">{t('publicFeedSaveError')}</div>}
      <p className="sr-only" role="status" aria-live="polite">{notice}</p>
      <ConfirmModal
        isOpen={confirmingOff}
        onClose={() => setConfirmingOff(false)}
        onConfirm={() => void save(false)}
        title={t('publicFeedOffTitle')}
        message={t('publicFeedOffMessage')}
        confirmLabel={t('publicFeedOffConfirm')}
        theme={isDark ? 'dark' : 'light'}
        t={t}
      />
    </>
  );
}

export default PublicFeedSetting;

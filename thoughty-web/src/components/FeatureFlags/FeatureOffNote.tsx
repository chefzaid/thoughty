import type { TranslationFunction } from '../../types';
import type { DiaryAiTranslationKey } from '../../utils/translations.diaryAi';
import type { FeatureFlagsTranslationKey } from '../../utils/translations.featureFlags';
import type { FeedParticipationTranslationKey } from '../../utils/translations.feedParticipation';
import './FeatureOffNote.css';

interface FeatureOffNoteProps {
  /**
   * What the note says, such as `featureOffAi`, `diaryAiOffNotice` (`diaryAiAskNotice`) where the diary shown has AI off
   * (asks each time), or `publicFeedOffFeedNote` in the feed of a writer out of it.
   */
  readonly message: FeatureFlagsTranslationKey | DiaryAiTranslationKey | Extract<FeedParticipationTranslationKey, 'publicFeedOffFeedNote'>;
  readonly theme?: 'light' | 'dark';
  readonly className?: string;
  readonly t: TranslationFunction;
}

/** Says, where a switched-off feature would be, that it is off for now and that nothing was lost. */
function FeatureOffNote({ message, theme, className = '', t }: FeatureOffNoteProps) {
  return (
    <p
      className={`feature-off-note ${theme === 'light' ? 'light' : 'dark'} ${className}`.trim()}
      data-testid="feature-off-note"
      role="note"
    >
      <span className="codicon codicon-debug-pause" aria-hidden="true" />
      <span>{t(message)}</span>
    </p>
  );
}

export default FeatureOffNote;

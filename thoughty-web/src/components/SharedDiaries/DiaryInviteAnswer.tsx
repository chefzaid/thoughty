import './SharedDiaries.css';
import { useState } from 'react';

import type { TranslationFunction } from '../../types';
import { useSharedDiaryActions } from './useSharedDiaries';

interface DiaryInviteAnswerProps {
  readonly diaryId: number;
  /** Called once the answer was saved, with whether the invite was accepted. */
  readonly onAnswered?: (accepted: boolean) => void;
  readonly t: TranslationFunction;
}

/**
 * Accept or Decline for an invite to write in another writer's diary, in the bell and in Manage Diaries. Accepting
 * puts the diary among the reader's diaries at once.
 */
export default function DiaryInviteAnswer({ diaryId, onAnswered, t }: DiaryInviteAnswerProps) {
  const { accept, decline } = useSharedDiaryActions();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [answered, setAnswered] = useState<'accepted' | 'declined' | null>(null);

  const answer = async (accepted: boolean) => {
    setBusy(true);
    setError(null);
    const failure = await (accepted ? accept(diaryId) : decline(diaryId));
    setBusy(false);
    if (failure) {
      setError(failure);
      return;
    }
    setAnswered(accepted ? 'accepted' : 'declined');
    onAnswered?.(accepted);
  };

  if (answered) {
    return <span className="shared-diary-answered" role="status">{t(answered === 'accepted' ? 'sharedDiaryAccept' : 'sharedDiaryDecline')} ✓</span>;
  }
  return (
    <span className="shared-diary-answer">
      <button type="button" className="shared-diary-accept" disabled={busy} onClick={() => void answer(true)}>{t('sharedDiaryAccept')}</button>
      <button type="button" className="shared-diary-decline" disabled={busy} onClick={() => void answer(false)}>{t('sharedDiaryDecline')}</button>
      {error && <span className="shared-diary-error" role="alert">{t(error)}</span>}
    </span>
  );
}

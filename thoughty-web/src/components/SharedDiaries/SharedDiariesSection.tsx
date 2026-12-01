import './SharedDiaries.css';
import { useEffect, useId, useRef, useState } from 'react';

import { useAuthenticatedService } from '../../hooks/useAuthenticatedService';
import { createSharedDiariesService, type SharedDiary } from '../../services/api';
import type { TranslationFunction } from '../../types';
import { downloadBlob } from '../../utils/downloadFile';
import { writersToday } from '../../utils/entryDate';
import { FeedAvatar } from '../FeedPage/FeedAuthor';
import DiaryInviteAnswer from './DiaryInviteAnswer';
import { useDiaryInvites, useSharedDiaryActions, useSharedWithMe } from './useSharedDiaries';

/** How each AI mode is named, the owner's, which applies to every member's entries (ADR 0026). */
const AI_MODE_LABELS: Record<SharedDiary['aiMode'], string> = {
  on: 'diaryAiModeOn',
  off: 'diaryAiModeOff',
  ask: 'diaryAiModeAsk',
  local: 'diaryAiModeLocal',
};

interface SharedDiariesSectionProps {
  readonly theme: 'light' | 'dark';
  readonly t: TranslationFunction;
}

/**
 * Manage Diaries' part for the diaries of other writers: the invites waiting (accept or decline), and the diaries
 * shared with the writer, each with its owner, the settings the owner chooses for it (its AI mode, which applies to
 * every member's entries, and its starting template), and a way to leave it. Leaving says first, before it is confirmed, that
 * the entries they wrote stay in the diary, which is its owner's, and offers to download them.
 */
export default function SharedDiariesSection({ theme, t }: SharedDiariesSectionProps) {
  const invites = useDiaryInvites();
  const shared = useSharedWithMe(true);
  const [leaving, setLeaving] = useState<SharedDiary | null>(null);

  if ((invites.data?.length ?? 0) === 0 && shared.length === 0) return null;
  return (
    <div className="diaries-list shared-diaries">
      {(invites.data?.length ?? 0) > 0 && (
        <section aria-labelledby="shared-diary-invites-heading">
          <h2 id="shared-diary-invites-heading">{t('sharedDiaryInvitesTitle')}</h2>
          <ul className="shared-diary-cards">
            {invites.data?.map((invite) => (
              <li key={invite.diary.id} className="shared-diary-card">
                <FeedAvatar author={invite.owner} />
                <span className="shared-diary-card-text">
                  {t('sharedDiaryInviteFrom', { username: invite.owner.username, diary: `${invite.diary.icon} ${invite.diary.name}` })}
                </span>
                <DiaryInviteAnswer diaryId={invite.diary.id} t={t} />
              </li>
            ))}
          </ul>
        </section>
      )}
      {shared.length > 0 && (
        <section aria-labelledby="shared-with-you-heading">
          <h2 id="shared-with-you-heading">{t('sharedWithYouTitle')}</h2>
          <p className="shared-diary-note">{t('sharedWithYouHint')}</p>
          <ul className="shared-diary-cards">
            {shared.map((diary) => (
              <li key={diary.id} className="shared-diary-card">
                <span className="diary-icon" aria-hidden="true">{diary.icon || '📓'}</span>
                <span className="shared-diary-card-text">
                  <strong>{diary.name}</strong>
                  <span className="shared-diary-owner">
                    <FeedAvatar author={diary.owner} />
                    {t('sharedDiaryOwnedBy', { username: diary.owner.username })}
                  </span>
                  <span className="shared-diary-note">
                    {t('sharedDiarySetByOwner', { username: diary.owner.username, mode: t(AI_MODE_LABELS[diary.aiMode]) })}
                  </span>
                </span>
                {leaving?.id === diary.id ? (
                  <LeaveSharedDiaryConfirm diary={diary} onClose={() => setLeaving(null)} theme={theme} t={t} />
                ) : (
                  <button type="button" className="shared-diary-leave" onClick={() => setLeaving(diary)}>{t('sharedDiaryLeave')}</button>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

interface LeaveSharedDiaryConfirmProps {
  readonly diary: SharedDiary;
  readonly onClose: () => void;
  readonly theme: 'light' | 'dark';
  readonly t: TranslationFunction;
}

/**
 * Asks, under the diary, before the writer leaves it, saying what becomes of their entries, with their download at
 * hand; focus moves to the question.
 */
function LeaveSharedDiaryConfirm({ diary, onClose, theme, t }: LeaveSharedDiaryConfirmProps) {
  const service = useAuthenticatedService(createSharedDiariesService);
  const { leave } = useSharedDiaryActions();
  const titleId = useId();
  const textId = useId();
  const titleRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => titleRef.current?.focus(), []);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ text: string; error: boolean } | null>(null);

  const exportMine = async () => {
    setBusy(true);
    const file = await service.exportMine(diary.id, writersToday());
    setBusy(false);
    if (!file) {
      setNotice({ text: t('sharedDiaryExportError'), error: true });
      return;
    }
    downloadBlob(file.blob, file.filename);
    setNotice({ text: t('sharedDiaryExported', { name: diary.name }), error: false });
  };

  const confirmLeave = async () => {
    setBusy(true);
    const failure = await leave(diary.id);
    setBusy(false);
    if (failure) setNotice({ text: t(failure), error: true });
    else onClose();
  };

  return (
    <section className={`shared-diary-leave-confirm-panel ${theme}`} aria-labelledby={titleId} aria-describedby={textId}>
      <h3 id={titleId} ref={titleRef} tabIndex={-1}>{t('sharedDiaryLeaveTitle', { name: diary.name })}</h3>
      <p id={textId}>{t('sharedDiaryLeaveConfirm', { name: diary.name, username: diary.owner.username })}</p>
      {notice && <p className={notice.error ? 'shared-diary-error' : 'shared-diary-note'} role={notice.error ? 'alert' : 'status'}>{notice.text}</p>}
      <div className="shared-diary-leave-actions">
        <button type="button" disabled={busy} onClick={() => void exportMine()}>
          <span className="codicon codicon-cloud-download" aria-hidden="true" />
          {t('sharedDiaryExportMine')}
        </button>
        <button type="button" onClick={onClose}>{t('cancel')}</button>
        <button type="button" className="shared-diary-leave-confirm" disabled={busy} onClick={() => void confirmLeave()}>{t('sharedDiaryLeave')}</button>
      </div>
    </section>
  );
}

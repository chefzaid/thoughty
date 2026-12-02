import './SharedDiaries.css';
import { useId, useState, type FormEvent } from 'react';

import type { DiaryMember } from '../../services/api';
import type { TranslationFunction } from '../../types';
import ConfirmModal from '../ConfirmModal/ConfirmModal';
import { FeedAvatar } from '../FeedPage/FeedAuthor';
import { useWritersToMessage } from '../Messages/useWritersToMessage';
import { useDiaryMembers, useSharedDiaryActions } from './useSharedDiaries';
import { useAppLimits } from '../../utils/appLimits';
import HelpArticleLink from '../HelpCentre/HelpArticleLink';

/** The diary fields the panel reads. */
interface SharedDiaryTarget {
  readonly id: number;
  readonly name: string;
  readonly isDefault: boolean;
  readonly isLocked?: boolean;
}

interface DiaryMembersPanelProps {
  readonly diary: SharedDiaryTarget;
  readonly theme: 'light' | 'dark';
  readonly t: TranslationFunction;
}

/** What a member's row says of them: the owner, a co-writer, or a writer invited who has not answered. */
function memberStatus(member: DiaryMember, t: TranslationFunction): string {
  if (member.role === 'owner') return t('sharedDiaryOwner');
  return t(member.status === 'invited' ? 'sharedDiaryInvited' : 'sharedDiaryCoWriter');
}

/**
 * Sharing one of the writer's diaries, in Manage Diaries: its writers and the invites waiting, inviting a writer who
 * follows them and whom they follow, and cancelling an invite or removing a co-writer once confirmed (what that
 * co-writer wrote stays in the diary, as the owner's). The default diary, a locked one and the memoir's are not shared.
 */
export default function DiaryMembersPanel({ diary, theme, t }: DiaryMembersPanelProps) {
  const members = useDiaryMembers(diary.id);
  const writers = useWritersToMessage();
  const { invite, remove } = useSharedDiaryActions();
  const headingId = useId();
  const inviteId = useId();
  const [inviting, setInviting] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingRemoval, setPendingRemoval] = useState<DiaryMember | null>(null);

  const list = members.data?.members ?? [];
  const { sharedDiaryMembers } = useAppLimits();
  const limit = members.data?.limit ?? sharedDiaryMembers;
  const inDiary = new Set(list.map((member) => member.writer.id));
  const candidates = (writers.data ?? []).filter((writer) => !inDiary.has(writer.id));
  const full = list.length >= limit;
  const shareable = !diary.isDefault && !diary.isLocked;

  const run = async (action: () => Promise<string | null>) => {
    setBusy(true);
    setError(null);
    const failure = await action();
    setBusy(false);
    if (failure) setError(failure);
    return failure === null;
  };

  const submitInvite = async (event: FormEvent) => {
    event.preventDefault();
    if (inviting && await run(() => invite(diary.id, Number(inviting)))) setInviting('');
  };

  const confirmRemoval = () => {
    const member = pendingRemoval;
    setPendingRemoval(null);
    if (member) void run(() => remove(diary.id, member.writer.id));
  };

  return (
    <section className="shared-diary-panel" aria-labelledby={headingId}>
      <h3 id={headingId}>{t('sharedDiaryMembersTitle', { name: diary.name })}</h3>
      <p className="shared-diary-note">{t('sharedDiaryHint')}</p>
      <p className="shared-diary-note">
        <HelpArticleLink category="diaries-and-tags" article="shared-diaries">{t('helpLinkSharedDiaries')}</HelpArticleLink>
      </p>
      {members.isError && <p className="shared-diary-error" role="alert">{t('sharedDiariesLoadError')}</p>}
      {list.length > 0 && (
        <ul className="shared-diary-members">
          {list.map((member) => (
            <li key={member.writer.id}>
              <FeedAvatar author={member.writer} />
              <span className="shared-diary-member-name">
                {member.role === 'owner' ? t('sharedDiaryYou', { username: member.writer.username }) : member.writer.username}
              </span>
              <span className="shared-diary-member-status">{memberStatus(member, t)}</span>
              {member.role !== 'owner' && (
                <button
                  type="button"
                  disabled={busy}
                  // An invite no one answered yet goes at once; a co-writer leaves only once confirmed
                  onClick={() => (member.status === 'invited' ? void run(() => remove(diary.id, member.writer.id)) : setPendingRemoval(member))}
                >
                  {t(member.status === 'invited' ? 'sharedDiaryCancelInvite' : 'sharedDiaryRemove')}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {!shareable && <p className="shared-diary-note">{t('sharedDiaryNotShareable')}</p>}
      {shareable && full && <p className="shared-diary-note">{t('sharedDiaryFull', { limit })}</p>}
      {shareable && !full && candidates.length > 0 && (
        <form className="shared-diary-invite" onSubmit={(event) => void submitInvite(event)}>
          <label htmlFor={inviteId}>{t('sharedDiaryInviteLabel')}</label>
          <select id={inviteId} value={inviting} onChange={(event) => setInviting(event.target.value)}>
            <option value="">{t('sharedDiaryInviteChoose')}</option>
            {candidates.map((writer) => <option key={writer.id} value={writer.id}>{writer.username}</option>)}
          </select>
          <button type="submit" disabled={busy || !inviting}>{t('sharedDiaryInviteSubmit')}</button>
        </form>
      )}
      {shareable && !full && writers.data && candidates.length === 0 && (
        <p className="shared-diary-note">{t('sharedDiaryInviteNone')}</p>
      )}
      {error && <p className="shared-diary-error" role="alert">{t(error)}</p>}
      <ConfirmModal
        isOpen={pendingRemoval !== null}
        onClose={() => setPendingRemoval(null)}
        onConfirm={confirmRemoval}
        title={t('sharedDiaryRemoveTitle', { username: pendingRemoval?.writer.username ?? '' })}
        message={t('sharedDiaryRemoveConfirm', { username: pendingRemoval?.writer.username ?? '', name: diary.name })}
        confirmLabel={t('sharedDiaryRemove')}
        theme={theme}
        t={t}
      />
    </section>
  );
}

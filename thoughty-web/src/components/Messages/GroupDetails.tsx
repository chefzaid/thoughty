import { useId, useState, type FormEvent } from 'react';

import type { ConversationGroup } from '../../services/api';
import type { TranslationFunction } from '../../types';
import ConfirmModal from '../ConfirmModal/ConfirmModal';
import { FeedAvatar } from '../FeedPage/FeedAuthor';
import { useAppLimits } from '../../utils/appLimits';
import { GROUP_NAME_MAX_LENGTH } from './conversationTitle';
import { useGroupActions } from './useGroupConversation';
import { useWritersToMessage } from './useWritersToMessage';

interface GroupDetailsProps {
  readonly conversationId: number;
  readonly group: ConversationGroup;
  /** Back to the conversations once the reader has left the group. */
  readonly onLeft: () => void;
  readonly theme: 'light' | 'dark';
  readonly t: TranslationFunction;
}

/**
 * A group's members, the creator marked; for its creator, renaming it and adding a writer who follows them back;
 * and leaving it, once confirmed, for every member.
 */
export default function GroupDetails({ conversationId, group, onLeft, theme, t }: GroupDetailsProps) {
  const { groupMembers } = useAppLimits();
  const { rename, addMember, leave } = useGroupActions(conversationId);
  const writers = useWritersToMessage();
  const headingId = useId();
  const nameId = useId();
  const nameHintId = useId();
  const addId = useId();
  const [renaming, setRenaming] = useState(false);
  const [name, setName] = useState(group.name ?? '');
  const [adding, setAdding] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmLeave, setConfirmLeave] = useState(false);

  const memberIds = new Set(group.members.map((member) => member.id));
  const candidates = (writers.data ?? []).filter((writer) => !memberIds.has(writer.id));

  const run = async (action: () => Promise<string | null>, after?: () => void) => {
    setBusy(true);
    setError(null);
    const failure = await action();
    setBusy(false);
    if (failure) setError(failure);
    else after?.();
  };

  const submitName = (event: FormEvent) => {
    event.preventDefault();
    void run(() => rename(name), () => setRenaming(false));
  };

  const submitMember = (event: FormEvent) => {
    event.preventDefault();
    if (adding) void run(() => addMember(Number(adding)), () => setAdding(''));
  };

  const confirmLeaving = () => {
    setConfirmLeave(false);
    void run(leave, onLeft);
  };

  return (
    <section className="messages-group" aria-labelledby={headingId}>
      <h3 id={headingId}>{t('groupMembersTitle')}</h3>
      <ul className="messages-group-members">
        <li>
          <span>{t('groupMemberYou')}</span>
          {group.isCreator && <span className="messages-group-creator">{t('groupCreatorMark')}</span>}
        </li>
        {group.members.map((member) => (
          <li key={member.id}>
            <FeedAvatar author={member} />
            <span>{member.username}</span>
            {member.id === group.creatorId && <span className="messages-group-creator">{t('groupCreatorMark')}</span>}
          </li>
        ))}
      </ul>
      {group.creatorId === null && <p className="messages-note">{t('groupCreatorLeft')}</p>}
      {group.isCreator && renaming && (
        <form className="messages-group-form" onSubmit={submitName}>
          <label htmlFor={nameId}>{t('groupRenameLabel')}</label>
          <input
            id={nameId}
            value={name}
            maxLength={GROUP_NAME_MAX_LENGTH}
            aria-describedby={nameHintId}
            onChange={(event) => setName(event.target.value)}
          />
          <button type="submit" disabled={busy}>{t('groupRenameSave')}</button>
          <button type="button" onClick={() => setRenaming(false)}>{t('cancel')}</button>
          <p id={nameHintId} className="messages-note">{t('groupRenameHint')}</p>
        </form>
      )}
      {group.isCreator && group.canAddMembers && candidates.length > 0 && (
        <form className="messages-group-form" onSubmit={submitMember}>
          <label htmlFor={addId}>{t('groupAddMemberLabel')}</label>
          <select id={addId} value={adding} onChange={(event) => setAdding(event.target.value)}>
            <option value="">{t('groupAddMember')}</option>
            {candidates.map((writer) => <option key={writer.id} value={writer.id}>{writer.username}</option>)}
          </select>
          <button type="submit" disabled={busy || !adding}>{t('groupAddMemberSubmit')}</button>
        </form>
      )}
      {group.isCreator && group.canAddMembers && writers.data && candidates.length === 0 && (
        <p className="messages-note">{t('groupAddMemberNone')}</p>
      )}
      {group.isCreator && !group.canAddMembers && (
        <p className="messages-note">{t('groupFull', { limit: groupMembers })}</p>
      )}
      <div className="messages-group-actions">
        {group.isCreator && !renaming && (
          <button type="button" onClick={() => {
            setName(group.name ?? '');
            setRenaming(true);
          }}>
            <span className="codicon codicon-edit" aria-hidden="true" />
            {t('groupRename')}
          </button>
        )}
        <button type="button" disabled={busy} onClick={() => setConfirmLeave(true)}>
          <span className="codicon codicon-sign-out" aria-hidden="true" />
          {t('groupLeave')}
        </button>
      </div>
      {error && <p className="messages-error" role="alert">{t(error)}</p>}
      <ConfirmModal
        isOpen={confirmLeave}
        onClose={() => setConfirmLeave(false)}
        onConfirm={confirmLeaving}
        title={t('groupLeaveTitle')}
        message={t(group.isCreator ? 'groupLeaveConfirmCreator' : 'groupLeaveConfirm')}
        confirmLabel={t('groupLeave')}
        theme={theme}
        t={t}
      />
    </section>
  );
}

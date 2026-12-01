import { useId, useState, type FormEvent } from 'react';

import type { FollowedUser } from '../../services/api';
import type { TranslationFunction } from '../../types';
import { useAppLimits } from '../../utils/appLimits';
import { GROUP_NAME_MAX_LENGTH } from './conversationTitle';
import { MESSAGE_MAX_LENGTH } from './MessageComposer';
import { useCreateGroup } from './useGroupConversation';

/** How many other writers a new group needs at least, as the API asks. */
const MIN_OTHER_MEMBERS = 2;

interface NewGroupFormProps {
  /** The writers the reader may put in a group: those they follow who follow them back. */
  readonly writers: readonly FollowedUser[];
  readonly onCreated: (conversationId: number) => void;
  readonly onCancel: () => void;
  readonly t: TranslationFunction;
}

/** Makes a group: its members among the reader's mutual followers, an optional name, and its first message. */
export default function NewGroupForm({ writers, onCreated, onCancel, t }: NewGroupFormProps) {
  const { groupMembers } = useAppLimits();
  const createGroup = useCreateGroup();
  const hintId = useId();
  const nameId = useId();
  const nameHintId = useId();
  const messageId = useId();
  const errorId = useId();
  const [chosen, setChosen] = useState<number[]>([]);
  const [name, setName] = useState('');
  const [body, setBody] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const toggle = (id: number) => {
    setError(null);
    setChosen((current) => current.includes(id) ? current.filter((other) => other !== id) : [...current, id]);
  };

  /** Why the group cannot be made yet, as a translated sentence; null when it can. */
  const problem = (): string | null => {
    if (chosen.length < MIN_OTHER_MEMBERS) return t('groupCreateChooseMore');
    if (chosen.length > groupMembers - 1) return t('groupCreateTooMany', { limit: groupMembers });
    return body.trim() ? null : t('groupCreateWriteMessage');
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (sending) return;
    const invalid = problem();
    if (invalid) {
      setError(invalid);
      return;
    }
    setSending(true);
    setError(null);
    const trimmed = name.trim();
    const result = await createGroup({ memberIds: chosen, body: body.trim(), ...(trimmed ? { name: trimmed } : {}) });
    setSending(false);
    if ('error' in result) setError(t(result.error));
    else onCreated(result.id);
  };

  return (
    <form className="messages-new-group" aria-label={t('groupCreateTitle')} aria-describedby={hintId} onSubmit={(event) => void submit(event)} noValidate>
      <p id={hintId} className="messages-note">{t('groupCreateHint', { limit: groupMembers })}</p>
      <fieldset aria-describedby={error ? errorId : undefined}>
        <legend>{t('groupCreateMembers')}</legend>
        {writers.map((writer) => (
          <label key={writer.id}>
            <input type="checkbox" checked={chosen.includes(writer.id)} onChange={() => toggle(writer.id)} />
            <span>{writer.username}</span>
          </label>
        ))}
      </fieldset>
      <label htmlFor={nameId}>{t('groupCreateName')}</label>
      <input id={nameId} value={name} maxLength={GROUP_NAME_MAX_LENGTH} aria-describedby={nameHintId} onChange={(event) => setName(event.target.value)} />
      <p id={nameHintId} className="messages-note">{t('groupCreateNameHint')}</p>
      <label htmlFor={messageId}>{t('groupCreateMessage')}</label>
      <textarea
        id={messageId}
        value={body}
        rows={2}
        maxLength={MESSAGE_MAX_LENGTH}
        onChange={(event) => {
          setBody(event.target.value);
          setError(null);
        }}
      />
      {error && <p id={errorId} className="messages-error" role="alert">{error}</p>}
      <div className="messages-new-group-buttons">
        <button type="submit" aria-disabled={sending}>
          <span className="codicon codicon-organization" aria-hidden="true" />
          {sending ? t('groupCreating') : t('groupCreateSubmit')}
        </button>
        <button type="button" onClick={onCancel}>{t('cancel')}</button>
      </div>
    </form>
  );
}

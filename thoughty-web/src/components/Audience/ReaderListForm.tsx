import { useId, useState, type FormEvent } from 'react';

import type { FollowedUser, ReaderList, ReaderListDraft } from '../../services/api';
import type { TranslationFunction } from '../../types';

/** As the API takes a list name. */
export const READER_LIST_NAME_MAX_LENGTH = 60;

interface ReaderListFormProps {
  /** The list being changed, or none for a new one. */
  readonly list: ReaderList | null;
  readonly followers: readonly FollowedUser[];
  readonly theme: 'light' | 'dark';
  readonly t: TranslationFunction;
  /** Saves the list; answers the error to show, or nothing once saved. */
  readonly onSave: (draft: ReaderListDraft) => Promise<string | null>;
  readonly onCancel: () => void;
}

/** A list's name and its members, chosen among the writer's approved followers. */
export default function ReaderListForm({ list, followers, theme, t, onSave, onCancel }: ReaderListFormProps) {
  const [name, setName] = useState(list?.name ?? '');
  const [memberIds, setMemberIds] = useState<number[]>(list?.members.map((member) => member.id) ?? []);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const nameId = useId();
  const errorId = useId();

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) {
      setError(t('readerListNameRequired'));
      return;
    }
    setSaving(true);
    const failure = await onSave({ name: name.trim(), memberIds });
    setSaving(false);
    if (failure) setError(t(failure));
  };

  return (
    <form className={`reader-list-form ${theme}`} onSubmit={(event) => void submit(event)} noValidate>
      <fieldset disabled={saving}>
        <legend className="setting-label">{list ? t('readerListEditTitle', { name: list.name }) : t('readerListNew')}</legend>
        <label className="reader-list-field" htmlFor={nameId}>
          <span>{t('readerListName')}</span>
          <input
            id={nameId}
            type="text"
            className={`setting-input ${theme}`}
            value={name}
            maxLength={READER_LIST_NAME_MAX_LENGTH}
            placeholder={t('readerListNamePlaceholder')}
            onChange={(event) => {
              setName(event.target.value);
              setError('');
            }}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
          />
        </label>
        <fieldset className="reader-list-members">
          <legend>{t('readerListMembers')}</legend>
          {followers.length === 0 && <p className="setting-description">{t('audienceNoFollowers')}</p>}
          {followers.map((follower) => (
            <label key={follower.id} className="reader-list-check">
              <input
                type="checkbox"
                checked={memberIds.includes(follower.id)}
                onChange={(event) =>
                  setMemberIds((current) =>
                    event.target.checked ? [...current, follower.id] : current.filter((id) => id !== follower.id),
                  )
                }
              />
              {follower.username}
            </label>
          ))}
        </fieldset>
        {error && <p id={errorId} className="password-error" role="alert">{error}</p>}
        <div className="reader-list-actions">
          <button type="button" className={`btn-download-data ${theme}`} onClick={onCancel}>{t('cancel')}</button>
          <button type="submit" className={`btn-download-data ${theme}`}>
            {saving ? t('audienceSaving') : t(list ? 'readerListSave' : 'readerListCreate')}
          </button>
        </div>
      </fieldset>
    </form>
  );
}

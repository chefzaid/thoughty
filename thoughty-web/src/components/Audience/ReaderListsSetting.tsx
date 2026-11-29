import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import type { ReaderList, ReaderListDraft } from '../../services/api';
import type { TranslationFunction } from '../../types';
import { pluralPhrase } from '../../utils/pluralPhrase';
import type { Language } from '../../utils/translations';
import ConfirmModal from '../ConfirmModal/ConfirmModal';
import ReaderListForm from './ReaderListForm';
import { READER_LISTS_QUERY_KEY, useApprovedFollowers, useAudiencesService, useReaderLists } from './useAudienceData';
import './ReaderListsSetting.css';

interface ReaderListsSettingProps {
  readonly isDark: boolean;
  readonly language: Language;
  readonly t: TranslationFunction;
}

/** What the deletion asks: an unused list goes at once; one in use says its entries lose its members. */
function deleteMessage(list: ReaderList, t: TranslationFunction, language: Language): string {
  return list.entryCount === 0
    ? t('readerListDeleteUnused', { name: list.name })
    : pluralPhrase(t, 'readerListDeleteInUse', list.entryCount, language, { name: list.name });
}

/**
 * Profile › Public entries: the writer's lists of approved followers ("Family"), to share an entry with all of
 * them at once. Each can be renamed, its members changed (the entries shared with it follow at once) or deleted,
 * after a warning when entries use it.
 */
export default function ReaderListsSetting({ isDark, language, t }: ReaderListsSettingProps) {
  const service = useAudiencesService();
  const queryClient = useQueryClient();
  const lists = useReaderLists();
  const followers = useApprovedFollowers();
  const [editing, setEditing] = useState<ReaderList | 'new' | null>(null);
  const [deleting, setDeleting] = useState<ReaderList | null>(null);
  const [deleteError, setDeleteError] = useState('');
  const theme = isDark ? 'dark' : 'light';

  const refresh = () => queryClient.invalidateQueries({ queryKey: READER_LISTS_QUERY_KEY });
  const save = async (draft: ReaderListDraft) => {
    const result = editing === 'new' || editing === null
      ? await service.createReaderList(draft)
      : await service.updateReaderList(editing.id, draft);
    if (!result.data) return result.error;
    await refresh();
    setEditing(null);
    return null;
  };
  const remove = async (list: ReaderList) => {
    setDeleteError('');
    const result = await service.deleteReaderList(list.id);
    if (!result.data) {
      setDeleteError(t(result.error ?? 'readerListDeleteError'));
      return;
    }
    await refresh();
  };

  return (
    <div className="setting-row reader-lists">
      <div className="setting-info">
        <span className="setting-label">{t('readerLists')}</span>
        <span className="setting-description">{t('readerListsDescription')}</span>
      </div>
      {lists.isPending && <span className="setting-description">{t('loading')}...</span>}
      {lists.isError && <div className="password-error" role="alert">{t('readerListsLoadError')}</div>}
      {lists.data?.length === 0 && editing === null && <span className="setting-description">{t('readerListsEmpty')}</span>}
      {lists.data && lists.data.length > 0 && (
        <ul className="reader-lists-items" aria-label={t('readerLists')}>
          {lists.data.map((list) => (
            <li key={list.id}>
              <div className="reader-list-summary">
                <span className="reader-list-name">{list.name}</span>
                <span className="setting-description">
                  {list.members.length > 0 ? list.members.map((member) => member.username).join(', ') : t('readerListNoMembers')}
                </span>
                <span className="setting-description">{pluralPhrase(t, 'readerListEntryCount', list.entryCount, language)}</span>
              </div>
              <div className="reader-list-actions">
                <button
                  type="button"
                  className={`btn-download-data ${theme}`}
                  aria-label={t('readerListEdit', { name: list.name })}
                  onClick={() => setEditing(list)}
                >
                  {t('edit')}
                </button>
                <button
                  type="button"
                  className={`btn-download-data ${theme}`}
                  aria-label={t('readerListDelete', { name: list.name })}
                  onClick={() => setDeleting(list)}
                >
                  {t('delete')}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {deleteError && <div className="password-error" role="alert">{deleteError}</div>}
      {editing === null ? (
        <button type="button" className={`btn-download-data ${theme}`} disabled={!lists.data} onClick={() => setEditing('new')}>
          <span className="codicon codicon-add" aria-hidden="true" />
          {t('readerListNew')}
        </button>
      ) : (
        <ReaderListForm
          key={editing === 'new' ? 'new' : editing.id}
          list={editing === 'new' ? null : editing}
          followers={followers.data ?? []}
          theme={theme}
          t={t}
          onSave={save}
          onCancel={() => setEditing(null)}
        />
      )}
      <ConfirmModal
        isOpen={deleting !== null}
        onClose={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) void remove(deleting);
          setDeleting(null);
        }}
        title={t('readerListDeleteTitle')}
        message={deleting ? deleteMessage(deleting, t, language) : ''}
        theme={theme}
        t={t}
      />
    </div>
  );
}

import { useQueryClient } from '@tanstack/react-query';

import { ENTRIES_QUERY_KEY } from '../../hooks/useJournalList';
import type { EntryAudienceInput } from '../../services/api';
import type { Entry, TranslationFunction } from '../../types';
import type { Language } from '../../utils/translations';
import AudienceDialog from './AudienceDialog';
import { entryAudienceQueryKey, useAudiencesService } from './useAudienceData';

interface EntryAudienceDialogProps {
  readonly entry: Pick<Entry, 'id' | 'visibility'>;
  readonly theme: 'light' | 'dark';
  readonly language: Language;
  readonly t: TranslationFunction;
  readonly onClose: () => void;
}

/**
 * A saved entry's "Share with selected people": the dialog opens on who it is shared with now, and saving it (or
 * making the entry private from it) changes the entry at once and reads the journal again.
 */
export default function EntryAudienceDialog({ entry, theme, language, t, onClose }: EntryAudienceDialogProps) {
  const service = useAudiencesService();
  const queryClient = useQueryClient();
  const shared = entry.visibility === 'selected';

  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ['app', ENTRIES_QUERY_KEY] }),
      queryClient.invalidateQueries({ queryKey: entryAudienceQueryKey(entry.id) }),
    ]);
  const save = async (audience: EntryAudienceInput) => {
    const result = await service.setEntryVisibility(entry.id, 'selected', audience);
    if (!result.data) return result.error;
    await refresh();
    return null;
  };
  const makePrivate = async () => {
    const result = await service.setEntryVisibility(entry.id, 'private');
    if (result.data) await refresh();
  };

  return (
    <AudienceDialog
      initial={shared ? null : { readerIds: [], listIds: [] }}
      entryId={entry.id}
      isDark={theme !== 'light'}
      language={language}
      t={t}
      onSave={save}
      onMakePrivate={shared ? () => void makePrivate() : undefined}
      onClose={onClose}
    />
  );
}

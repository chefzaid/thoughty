import { useCallback, useMemo, type Dispatch, type SetStateAction } from 'react';
import type { EntriesService } from '../services/api';
import { parseTagMetadata, serializeTagMetadata } from '../utils/tagMetadata';

interface UseAppTagActionsParams {
  readonly rawTagMetadata: string | undefined;
  readonly entriesService: Pick<EntriesService, 'renameTag' | 'deleteTag' | 'fetchTagUsage'>;
  readonly setComposerTags: Dispatch<SetStateAction<string[]>>;
  readonly setEditTags: Dispatch<SetStateAction<string[]>>;
  readonly setFilterTags: Dispatch<SetStateAction<string[]>>;
  readonly fetchEntries: () => void;
  readonly fetchProfileStats: () => void;
}

/**
 * Tag metadata parsing and tag rename/delete/usage actions shared between the app shell and Tag Manager.
 */
export function useAppTagActions({
  rawTagMetadata,
  entriesService,
  setComposerTags,
  setEditTags,
  setFilterTags,
  fetchEntries,
  fetchProfileStats,
}: UseAppTagActionsParams) {
  const tagMetadata = useMemo(() => parseTagMetadata(rawTagMetadata), [rawTagMetadata]);
  const serializedTagMetadata = useMemo(() => serializeTagMetadata(tagMetadata), [tagMetadata]);

  const handleRenameTag = useCallback(async (currentTag: string, nextTag: string) => {
    const result = await entriesService.renameTag(currentTag, nextTag);
    if (!result?.success) {
      return false;
    }

    const replaceTag = (previousTags: string[]) => [...new Set(previousTags.map((tag) => (tag === currentTag ? nextTag : tag)))];
    setComposerTags(replaceTag);
    setEditTags(replaceTag);
    setFilterTags(replaceTag);

    fetchEntries();
    fetchProfileStats();
    return true;
  }, [entriesService, fetchEntries, fetchProfileStats, setComposerTags, setEditTags, setFilterTags]);

  const handleDeleteTag = useCallback(async (tag: string) => {
    const result = await entriesService.deleteTag(tag);
    if (!result?.success) {
      return false;
    }

    const withoutTag = (previousTags: string[]) => previousTags.filter((current) => current !== tag);
    setComposerTags(withoutTag);
    setEditTags(withoutTag);
    setFilterTags(withoutTag);

    fetchEntries();
    fetchProfileStats();
    return true;
  }, [entriesService, fetchEntries, fetchProfileStats, setComposerTags, setEditTags, setFilterTags]);

  const handleLoadTagUsage = useCallback(
    () => entriesService.fetchTagUsage(),
    [entriesService],
  );

  return {
    tagMetadata,
    serializedTagMetadata,
    handleRenameTag,
    handleDeleteTag,
    handleLoadTagUsage,
  };
}

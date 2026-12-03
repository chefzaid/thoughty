import { useCallback, useEffect, useRef, useState } from 'react';
import type { NavigateFunction } from 'react-router-dom';

import type { Entry, SourceEntryInfo, ViewType } from '../types';
import type { useEntries } from './useAppState';
import { formatDiarySearchParam, getPathForView } from '../types';
import type { TransientMessage } from './useTransientMessage';
import { buildEntryPermalink, ENTRY_PERMALINK_PARAM, toSearchString } from '../utils/appRouting';

type EntriesState = ReturnType<typeof useEntries>;

interface UseEntryNavigationParams {
  /** Notes the journal as the writer asks for a jump; the check it gives drops the answer once they have moved on. */
  askJournal: () => () => boolean;
  currentDiaryId: number | null;
  currentView: ViewType | null;
  entriesService: EntriesState['entriesService'];
  filterArchiveStatus: EntriesState['filterArchiveStatus'];
  filterDateObj: EntriesState['filterDateObj'];
  filterFavorites: EntriesState['filterFavorites'];
  filterMood: EntriesState['filterMood'];
  filterEraId: EntriesState['filterEraId'];
  filterPersonId: EntriesState['filterPersonId'];
  filterTags: EntriesState['filterTags'];
  filterVisibility: EntriesState['filterVisibility'];
  /** Says that the entry to open could not be found. */
  entryToast: TransientMessage;
  /** The permalink that has landed; the entries list waits for the one in the route to land. */
  handledPermalinkEntryId: EntriesState['handledPermalinkEntryId'];
  isAuthenticated: boolean;
  navigate: NavigateFunction;
  openListAt: EntriesState['openListAt'];
  routeEntryId: number | undefined;
  search: EntriesState['search'];
  searchParams: URLSearchParams;
  setActiveTargetId: EntriesState['setActiveTargetId'];
  setCurrentDiaryId: React.Dispatch<React.SetStateAction<number | null>>;
  setFilterArchiveStatus: EntriesState['setFilterArchiveStatus'];
  setFilterDateObj: EntriesState['setFilterDateObj'];
  setFilterFavorites: EntriesState['setFilterFavorites'];
  setFilterMood: EntriesState['setFilterMood'];
  setFilterEraId: EntriesState['setFilterEraId'];
  setFilterPersonId: EntriesState['setFilterPersonId'];
  setFilterTags: EntriesState['setFilterTags'];
  setFilterVisibility: EntriesState['setFilterVisibility'];
  setHandledPermalinkEntryId: EntriesState['setHandledPermalinkEntryId'];
  /** Whether the list waits for the filters a jump resets; set while they change over. */
  filtersResetting: EntriesState['filtersResetting'];
  setFiltersResetting: EntriesState['setFiltersResetting'];
  setSearch: EntriesState['setSearch'];
  setSourceEntry: EntriesState['setSourceEntry'];
  setTargetEntryId: EntriesState['setTargetEntryId'];
  sourceEntry: EntriesState['sourceEntry'];
  /**
   * Whether a diary is shared with the writer (ADR 0026), null until the diaries are read: a permalink then waits, and
   * with one it is looked up first, so one to an entry of a diary shared with the writer opens in that diary's view.
   */
  sharesADiary?: boolean | null;
  t: (key: string) => string;
}

/** The diary a permalink opens in: its shared diary, or All diaries (null). */
interface PermalinkTarget {
  entryId: number;
  diaryId: number | null;
}

async function copyTextToClipboard(text: string): Promise<boolean> {
  if (!globalThis.navigator.clipboard?.writeText) {
    return false;
  }

  await globalThis.navigator.clipboard.writeText(text);
  return true;
}

export function useEntryNavigation({
  askJournal,
  currentDiaryId,
  currentView,
  entriesService,
  filterArchiveStatus,
  filterDateObj,
  filterFavorites,
  filterMood,
  filterEraId,
  filterPersonId,
  filterTags,
  filterVisibility,
  entryToast,
  handledPermalinkEntryId,
  isAuthenticated,
  navigate,
  openListAt,
  routeEntryId,
  search,
  searchParams,
  setActiveTargetId,
  setCurrentDiaryId,
  setFilterArchiveStatus,
  setFilterDateObj,
  setFilterFavorites,
  setFilterMood,
  setFilterEraId,
  setFilterPersonId,
  setFilterTags,
  setFilterVisibility,
  setHandledPermalinkEntryId,
  filtersResetting,
  setFiltersResetting,
  setSearch,
  setSourceEntry,
  setTargetEntryId,
  sourceEntry,
  sharesADiary = false,
  t,
}: Readonly<UseEntryNavigationParams>) {
  const showEntryNotFoundToast = entryToast.show;
  // The diary a jump resets the journal to: All diaries, or the shared diary of the entry it opens
  const resetTargetRef = useRef<number | null>(null);
  const [permalinkTarget, setPermalinkTarget] = useState<PermalinkTarget | null>(null);

  const needsJournalResetForPermalink = useCallback((targetDiaryId: number | null = resetTargetRef.current): boolean => {
    if (search !== '') {
      return true;
    }

    if (filterTags.length > 0) {
      return true;
    }

    if (filterDateObj !== null) {
      return true;
    }

    if (filterVisibility !== 'all') {
      return true;
    }

    if (filterFavorites) {
      return true;
    }

    if (filterMood !== '') {
      return true;
    }

    if (filterEraId !== null || filterPersonId !== null) {
      return true;
    }

    if (filterArchiveStatus !== 'all') {
      return true;
    }

    if (currentDiaryId !== targetDiaryId) {
      return true;
    }

    return currentView === 'journal' && searchParams.get('diary') !== formatDiarySearchParam(targetDiaryId);
  }, [
    currentDiaryId,
    currentView,
    filterDateObj,
    filterArchiveStatus,
    filterEraId,
    filterFavorites,
    filterMood,
    filterPersonId,
    filterTags,
    filterVisibility,
    search,
    searchParams,
  ]);

  const resetJournalFiltersForPermalink = useCallback((targetDiaryId: number | null = null): void => {
    resetTargetRef.current = targetDiaryId;
    if (!needsJournalResetForPermalink(targetDiaryId)) {
      return;
    }
    // The diary follows the address a render later, so the list waits for every filter to be reset
    setFiltersResetting(true);

    if (search !== '') {
      setSearch('');
    }

    if (filterTags.length > 0) {
      setFilterTags([]);
    }

    if (filterDateObj !== null) {
      setFilterDateObj(null);
    }

    if (filterVisibility !== 'all') {
      setFilterVisibility('all');
    }

    if (filterFavorites) {
      setFilterFavorites(false);
    }

    if (filterMood !== '') {
      setFilterMood('');
    }

    if (filterEraId !== null) {
      setFilterEraId(null);
    }

    if (filterPersonId !== null) {
      setFilterPersonId(null);
    }

    if (filterArchiveStatus !== 'all') {
      setFilterArchiveStatus('all');
    }

    if (currentDiaryId !== targetDiaryId) {
      setCurrentDiaryId(targetDiaryId);
    }

    if (currentView === 'journal') {
      const nextSearchParams = new URLSearchParams(searchParams);
      const diaryParam = formatDiarySearchParam(targetDiaryId);

      if (nextSearchParams.get('diary') !== diaryParam) {
        nextSearchParams.set('diary', diaryParam);
        navigate({
          pathname: getPathForView('journal'),
          search: toSearchString(nextSearchParams),
        }, { replace: true });
      }
    }
  }, [
    currentDiaryId,
    currentView,
    filterDateObj,
    filterArchiveStatus,
    filterEraId,
    filterFavorites,
    filterMood,
    filterPersonId,
    filterTags,
    filterVisibility,
    navigate,
    needsJournalResetForPermalink,
    search,
    searchParams,
    setCurrentDiaryId,
    setFilterArchiveStatus,
    setFilterDateObj,
    setFilterFavorites,
    setFilterEraId,
    setFilterMood,
    setFilterPersonId,
    setFilterTags,
    setFilterVisibility,
    setFiltersResetting,
    setSearch,
  ]);

  useEffect(() => {
    if (filtersResetting && !needsJournalResetForPermalink()) {
      setFiltersResetting(false);
    }
  }, [filtersResetting, needsJournalResetForPermalink, setFiltersResetting]);

  const clearJournalPermalink = useCallback(() => {
    if (currentView === 'journal' && searchParams.has(ENTRY_PERMALINK_PARAM)) {
      const nextSearchParams = new URLSearchParams(searchParams);
      nextSearchParams.delete(ENTRY_PERMALINK_PARAM);
      navigate({
        pathname: getPathForView('journal'),
        search: toSearchString(nextSearchParams),
      }, { replace: true });
      setHandledPermalinkEntryId(null);
    }
  }, [currentView, navigate, searchParams, setHandledPermalinkEntryId]);

  /** Opens the list around an entry and highlights it, keeping the filters as they are now. */
  const openEntry = useCallback((entryId: number) => {
    openListAt(entryId);
    setTargetEntryId(entryId);
    setActiveTargetId(entryId);
  }, [openListAt, setActiveTargetId, setTargetEntryId]);

  /**
   * Finds the entry a link names and opens the journal around it: in its diary's view when it is in a diary shared
   * with the writer, among all entries otherwise. `author` names the writer whose numbering the link uses.
   */
  const executeEntryNavigation = useCallback(async (
    date: string,
    index: number,
    author: string | null | undefined,
    sourceEntryInfo: SourceEntryInfo | null,
  ) => {
    // An answer that comes once the writer has moved on (another layout, diary, filter or page) is dropped
    const stillWanted = askJournal();
    const data = await entriesService.navigateByDate(date, index, author);
    if (!stillWanted()) return;
    if (data?.found && data.entryId) {
      if (sourceEntryInfo) {
        setSourceEntry({ id: sourceEntryInfo.id, date: sourceEntryInfo.date, index: sourceEntryInfo.index });
      }
      const targetDiaryId = data.entry?.author ? data.entry.diary_id ?? null : null;
      if (needsJournalResetForPermalink(targetDiaryId)) {
        resetJournalFiltersForPermalink(targetDiaryId);
      }
      openEntry(data.entryId);
    } else {
      showEntryNotFoundToast();
      setSourceEntry(null);
      setActiveTargetId(null);
    }
  }, [askJournal, entriesService, needsJournalResetForPermalink, openEntry, resetJournalFiltersForPermalink, setActiveTargetId, setSourceEntry, showEntryNotFoundToast]);

  const handleBackToSource = useCallback(() => {
    if (!sourceEntry) {
      return;
    }

    openListAt(sourceEntry.id);
    setTargetEntryId(sourceEntry.id);
    setSourceEntry(null);
    setActiveTargetId(null);
  }, [openListAt, setActiveTargetId, setSourceEntry, setTargetEntryId, sourceEntry]);

  const handleShareEntry = useCallback(async (entry: Entry): Promise<boolean> => {
    const url = buildEntryPermalink(entry.id);

    try {
      if (typeof globalThis.navigator.share === 'function') {
        // A titled entry is shared under its title, so the link reads as the entry it opens
        await globalThis.navigator.share({
          title: entry.title || t('shareEntry'),
          ...(entry.title ? { text: entry.title } : {}),
          url,
        });
        return true;
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        return false;
      }
    }

    try {
      return await copyTextToClipboard(url);
    } catch (error) {
      console.error('Error sharing entry:', error);
      return false;
    }
  }, [t]);

  /**
   * Follows a `[[date#n]]` link or a backlink. `author` is the writer whose entries the link numbers: `undefined` for
   * the source entry's own writer, `null` for the reader, or a username (`[[date#n@username]]`).
   */
  const handleNavigateToEntry = useCallback(async (
    date: string,
    index: number = 1,
    sourceEntryInfo: SourceEntryInfo | null = null,
    author?: string | null,
  ) => {
    clearJournalPermalink();
    await executeEntryNavigation(date, index, author === undefined ? sourceEntryInfo?.author : author, sourceEntryInfo);
  }, [clearJournalPermalink, executeEntryNavigation]);

  /**
   * Opens the list around an entry as it is filtered now (the random entry), leaving the filters, the diary
   * and the search alone, unlike a permalink, which opens its entry among all entries.
   */
  const handleOpenEntryInList = useCallback((entryId: number) => {
    clearJournalPermalink();
    setActiveTargetId(null);
    openListAt(entryId);
    setTargetEntryId(entryId);
  }, [clearJournalPermalink, openListAt, setActiveTargetId, setTargetEntryId]);

  useEffect(() => {
    if (routeEntryId === undefined) {
      if (handledPermalinkEntryId !== null) {
        setHandledPermalinkEntryId(null);
      }
      return;
    }

    // Once the permalink has landed, scrolling from it and later filter changes are left alone
    if (!isAuthenticated || handledPermalinkEntryId === routeEntryId) {
      return;
    }

    // With a diary shared with the writer, the entry is looked up first: one of a shared diary opens in its view
    if (sharesADiary === null) {
      return;
    }
    if (sharesADiary && permalinkTarget?.entryId !== routeEntryId) {
      let current = true;
      void entriesService.findEntry(routeEntryId).then((data) => {
        if (current) {
          setPermalinkTarget({ entryId: routeEntryId, diaryId: data?.entry?.author ? data.entry.diary_id ?? null : null });
        }
      });
      return () => {
        current = false;
      };
    }
    const targetDiaryId = permalinkTarget?.entryId === routeEntryId ? permalinkTarget.diaryId : null;

    if (needsJournalResetForPermalink(targetDiaryId)) {
      resetJournalFiltersForPermalink(targetDiaryId);
      return;
    }

    // The list opens around the entry; one the API cannot find leaves the list at its start, with a toast
    openEntry(routeEntryId);
    setHandledPermalinkEntryId(routeEntryId);
  }, [entriesService, handledPermalinkEntryId, isAuthenticated, needsJournalResetForPermalink, openEntry, permalinkTarget, resetJournalFiltersForPermalink, routeEntryId, setHandledPermalinkEntryId, sharesADiary]);

  return {
    handleBackToSource,
    handleNavigateToEntry,
    handleOpenEntryInList,
    handleShareEntry,
  };
}
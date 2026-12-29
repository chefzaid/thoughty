import { useCallback, useRef, useState } from 'react';
import type { FeedService, PublicFeedEntry, PublicFeedFilters, PublicFeedScope } from '../../services/api';

const PAGE_SIZE = 10;

interface UsePublicFeedPagesOptions {
  readonly feedService: FeedService;
  readonly scope: PublicFeedScope;
  readonly filters: Pick<PublicFeedFilters, 'tag' | 'search' | 'entry'>;
}

/**
 * Paginates the public feed with stale-generation guards and in-flight request deduplication
 * so infinite scroll and continuous text-to-speech share one request per page.
 */
export function usePublicFeedPages({ feedService, scope, filters }: UsePublicFeedPagesOptions) {
  const { tag, search, entry: entryId } = filters;
  const [entries, setEntries] = useState<PublicFeedEntry[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const generationRef = useRef(0);
  const pendingRequestsRef = useRef(new Map<string, Promise<PublicFeedEntry[]>>());

  const fetchPage = useCallback((
    requestScope: PublicFeedScope,
    requestedPage: number,
    replace: boolean,
    generation: number,
  ): Promise<PublicFeedEntry[]> => {
    const requestKey = `${generation}:${requestScope}:${requestedPage}`;
    const pending = pendingRequestsRef.current.get(requestKey);
    if (pending) return pending;

    setLoading(true);
    setError(null);
    const request = feedService
      .fetchPublicFeed(requestScope, requestedPage, PAGE_SIZE, { tag, search, entry: entryId })
      .then((result) => {
        pendingRequestsRef.current.delete(requestKey);
        if (generation !== generationRef.current) return [];

        if (!result.data) {
          setError(result.error || 'feedLoadError');
          setLoading(false);
          return [];
        }

        const loaded = result.data.entries;
        setEntries((current) => (replace ? loaded : [...current, ...loaded]));
        setPage(result.data.page);
        setTotal(result.data.total);
        setHasMore(result.data.hasMore);
        setLoading(false);
        return loaded;
      });
    pendingRequestsRef.current.set(requestKey, request);
    return request;
  }, [feedService, tag, search, entryId]);

  const reload = useCallback((onBeforeLoad?: () => void) => {
    const generation = generationRef.current + 1;
    generationRef.current = generation;
    onBeforeLoad?.();
    setEntries([]);
    setPage(1);
    setTotal(0);
    setHasMore(false);
    void fetchPage(scope, 1, true, generation);
  }, [fetchPage, scope]);

  const loadNextPage = useCallback(() => {
    if (!loading && hasMore) {
      void fetchPage(scope, page + 1, false, generationRef.current);
    }
  }, [fetchPage, hasMore, loading, page, scope]);

  const fetchNextPage = useCallback(
    () => fetchPage(scope, page + 1, false, generationRef.current),
    [fetchPage, page, scope],
  );

  const retry = useCallback(() => {
    const generation = generationRef.current + 1;
    generationRef.current = generation;
    void fetchPage(scope, entries.length === 0 ? 1 : page + 1, entries.length === 0, generation);
  }, [entries.length, fetchPage, page, scope]);

  const removeWriterEntries = useCallback((writerId: number) => {
    const gone = entries.filter((entry) => entry.author.id === writerId).length;
    setEntries((current) => current.filter((entry) => entry.author.id !== writerId));
    setTotal((current) => Math.max(0, current - gone));
  }, [entries]);

  return {
    entries,
    setEntries,
    total,
    hasMore,
    loading,
    error,
    reload,
    loadNextPage,
    fetchNextPage,
    retry,
    removeWriterEntries,
  };
}

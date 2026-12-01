import { createElement, type ReactNode } from 'react';
import { act, renderHook } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, expect, it, vi } from 'vitest';

import { RealtimeContext, type RealtimeChanges } from '../Realtime/realtime';
import { SHARED_DIARIES_QUERY_KEY } from './useSharedDiaries';
import { useSharedDiaryRealtime } from './useSharedDiaryRealtime';

const changes = (changed: Partial<RealtimeChanges>): RealtimeChanges => ({
  resync: false, conversations: new Set(), activity: false, entries: new Set(), feed: false, diaries: new Set(), ...changed,
});

function setup(read: (queryClient: QueryClient) => void = () => undefined) {
  let pushed: (changed: RealtimeChanges) => void = () => undefined;
  const subscribe = vi.fn((listener: (changed: RealtimeChanges) => void) => {
    pushed = listener;
    return () => undefined;
  });
  const queryClient = new QueryClient();
  read(queryClient);
  const invalidate = vi.spyOn(queryClient, 'invalidateQueries').mockResolvedValue(undefined);
  const wrapper = ({ children }: { children: ReactNode }) =>
    createElement(QueryClientProvider, { client: queryClient },
      createElement(RealtimeContext, { value: { connected: true, subscribe } }, children));
  renderHook(() => useSharedDiaryRealtime(), { wrapper });
  const invalidated = () => invalidate.mock.calls.map(([filters]) => (filters as { queryKey: unknown[] }).queryKey);
  return { push: (changed: Partial<RealtimeChanges>) => act(() => pushed(changes(changed))), invalidate, invalidated };
}

describe('useSharedDiaryRealtime', () => {
  it('reads the journal, the diaries and the members again when a shared diary changed', async () => {
    const { push, invalidate, invalidated } = setup();

    await push({ diaries: new Set([7, 9]) });

    expect(invalidated()).toEqual(expect.arrayContaining([
      ['app', 'diaries'], ['diary-members', 7], ['diary-members', 9], ['app', 'entries'], ['app', 'entry-dates'],
    ]));

    // Another push is none of its business
    invalidate.mockClear();
    await push({ activity: true, entries: new Set([3]), feed: true });
    expect(invalidate).not.toHaveBeenCalled();
  });

  it('reads them again after the socket opened again only while a diary is shared with the writer', async () => {
    const lonely = setup((queryClient) => queryClient.setQueryData(['app', 'diaries'], [{ id: 1, coWriterCount: 0 }]));
    await lonely.push({ resync: true });
    expect(lonely.invalidate).not.toHaveBeenCalled();

    const owner = setup((queryClient) => queryClient.setQueryData(['app', 'diaries'], [{ id: 1, coWriterCount: 2 }]));
    await owner.push({ resync: true });
    expect(owner.invalidated()).toContainEqual(['app', 'entries']);

    const coWriter = setup((queryClient) => queryClient.setQueryData(SHARED_DIARIES_QUERY_KEY, [{ id: 7 }]));
    await coWriter.push({ resync: true });
    expect(coWriter.invalidated()).toContainEqual(['app', 'entries']);
  });
});

import { QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { vi } from 'vitest';

import { createTestQueryClient } from '../../test/queryClient';
import { getTranslation } from '../../utils/translations';

export const en = (key: string, params?: Record<string, string | number>) => getTranslation('en', key, params);
export const fr = (key: string, params?: Record<string, string | number>) => getTranslation('fr', key, params);

export const follower = (id: number, username: string) => ({ id, username, avatarUrl: null, followedAt: '2026-11-01T08:00:00.000Z' });
export const readerList = (id: number, name: string, memberIds: number[], entryCount = 0) => ({
  id,
  name,
  members: memberIds.map((memberId) => ({ id: memberId, username: `writer${memberId}`, avatarUrl: null })),
  entryCount,
  createdAt: '2026-11-20T08:00:00.000Z',
});

/** The feed and audience services the Audience components reach through `useAuthenticatedService`. */
export function createAudienceServices() {
  return {
    fetchFollows: vi.fn().mockResolvedValue({
      data: { following: [], followers: [follower(3, 'omar'), follower(2, 'maya')] },
      error: null,
    }),
    fetchReaderLists: vi.fn().mockResolvedValue({ data: { lists: [readerList(5, 'Family', [2, 3], 2)] }, error: null }),
    fetchEntryAudience: vi.fn().mockResolvedValue({
      data: { readers: [{ id: 3, username: 'omar', avatarUrl: null }], lists: [], readerIds: [3] },
      error: null,
    }),
    setEntryVisibility: vi.fn().mockResolvedValue({ data: { success: true }, error: null }),
    createReaderList: vi.fn(),
    updateReaderList: vi.fn(),
    deleteReaderList: vi.fn().mockResolvedValue({ data: { success: true }, error: null }),
  };
}

export function withQueryClient(children: ReactNode) {
  return <QueryClientProvider client={createTestQueryClient()}>{children}</QueryClientProvider>;
}

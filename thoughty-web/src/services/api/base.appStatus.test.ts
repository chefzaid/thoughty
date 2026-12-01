import { describe, expect, it, vi } from 'vitest';

import { APP_STATUS_CHECK_EVENT } from '../../utils/appStatusCheck';
import { createAuthFetch } from './base';

describe('createAuthFetch and the app status', () => {
  it('asks for the app status again when a request answers 503, through the session’s fetch or without it', async () => {
    const checks = vi.fn();
    globalThis.addEventListener(APP_STATUS_CHECK_EVENT, checks);
    try {
      const session = vi.fn().mockResolvedValueOnce(new Response('{}', { status: 503 })).mockResolvedValueOnce(new Response('{}', { status: 200 }));
      const authFetch = createAuthFetch(session, () => 'token');
      await authFetch('/api/entries', { method: 'POST' });
      await authFetch('/api/entries');
      expect(checks).toHaveBeenCalledTimes(1);

      const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('{}', { status: 503 }));
      await createAuthFetch(undefined, () => null)('/api/entries', { method: 'POST' });
      expect(checks).toHaveBeenCalledTimes(2);
      fetchMock.mockRestore();
    } finally {
      globalThis.removeEventListener(APP_STATUS_CHECK_EVENT, checks);
    }
  });
});

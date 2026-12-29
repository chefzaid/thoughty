import { safeJsonParse } from '../services/api/base';
import { takeKeycloakSsoPreferencesQuery } from '../utils/keycloakSso';
import { API_BASE } from './authRequests';
import type { TokenResponse } from './authTypes';
import { clearSignOutPending, markSignOutPending } from './offlineSession';

/** Keys where older versions kept tokens in localStorage; they are removed on load. */
const LEGACY_TOKEN_KEYS = ['accessToken', 'refreshToken'] as const;
const REFRESH_LOCK_NAME = 'thoughty.auth-refresh';

/**
 * A refresh's outcome: a new access token, or none, and whether the server refused the session. Only a
 * `401` or `403` refuses it. A request that never got an answer, one from a server that is down (5xx),
 * and any other answer say nothing about the session; nor does a `429`, which also says how long to wait.
 */
export interface RefreshOutcome {
  token: string | null;
  refused: boolean;
  /** Set when the API asked to wait (`429`, or a wait still running): how long until a refresh may go. */
  retryInMs?: number;
}

export const NO_ANSWER: RefreshOutcome = { token: null, refused: false };

/**
 * Deletes tokens an older version left in localStorage. They are never sent anywhere: refresh
 * reads only the httpOnly cookie, so a leftover refresh token is just a secret to erase.
 */
export function removeLegacyStoredTokens(): void {
  try {
    for (const key of LEGACY_TOKEN_KEYS) {
      localStorage.removeItem(key);
    }
  } catch {
    // Storage is blocked (site data disabled): the page can neither read nor delete it.
  }
}

/**
 * Refresh tokens are single-use, so refreshes from several tabs must not race with the same
 * cookie. The Web Locks API runs them one at a time across tabs; each then sends the cookie the
 * previous one received.
 */
export function withRefreshLock<T>(task: () => Promise<T>): Promise<T> {
  const locks = typeof navigator === 'undefined' ? undefined : navigator.locks;
  return locks ? (locks.request(REFRESH_LOCK_NAME, task) as Promise<T>) : task();
}

/**
 * Asks the server to revoke the refresh token in its cookie and clear the cookie, after a refresh in
 * flight. A sign-out that reaches no working API is kept and sent again on the next load.
 */
export async function revokeRefreshCookie(): Promise<void> {
  try {
    const response = await withRefreshLock(() => fetch(`${API_BASE}/logout`, {
      method: 'POST',
      credentials: 'same-origin',
    }));
    if (response.status < 500) {
      clearSignOutPending();
      return;
    }
  } catch (err) {
    console.error('Logout error:', err);
  }
  markSignOutPending();
}

export async function exchangeKeycloakSession(
  onSession: (session: TokenResponse) => void,
): Promise<void> {
  try {
    // The visitor's language and theme, for an account the exchange creates
    const preferences = takeKeycloakSsoPreferencesQuery();
    const response = await fetch(preferences ? `${API_BASE}/sso?${preferences}` : `${API_BASE}/sso`);
    if (!response.ok) {
      return;
    }
    const session = await safeJsonParse<TokenResponse>(response);
    if (session) {
      onSession(session);
    }
  } catch (err) {
    console.error('Keycloak SSO exchange failed:', err);
  }
}

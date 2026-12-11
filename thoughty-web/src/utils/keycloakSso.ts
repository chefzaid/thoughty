import type { SignUpPreferences } from '../contexts/authTypes';
import { LANGUAGES } from './translations';

const KEYCLOAK_SSO_ATTEMPT_KEY = 'thoughty.keycloak-sso-attempt';
const KEYCLOAK_SSO_FAILED_KEY = 'thoughty.keycloak-sso-failed';
const KEYCLOAK_SSO_PREFERENCES_KEY = 'thoughty.keycloak-sso-preferences';
const KEYCLOAK_SSO_START_URL = 'https://keycloak.swirlit.dev/oauth2/start';

function readSession(key: string): string | null {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeSession(key: string, value: string): void {
  try {
    sessionStorage.setItem(key, value);
  } catch {
    // Storage blocked: continue without persisting SSO state
  }
}

function removeSession(key: string): void {
  try {
    sessionStorage.removeItem(key);
  } catch {
    // Storage blocked: nothing to clear
  }
}

export function hasPendingKeycloakSsoAttempt(): boolean {
  return readSession(KEYCLOAK_SSO_ATTEMPT_KEY) === 'pending';
}

export function clearKeycloakSsoAttempt(): void {
  removeSession(KEYCLOAK_SSO_ATTEMPT_KEY);
}

/** Remembers that the way back from Keycloak did not yield a session, for the sign-in page to say so. */
export function markKeycloakSsoFailed(): void {
  writeSession(KEYCLOAK_SSO_FAILED_KEY, 'true');
}

export function hasKeycloakSsoFailure(): boolean {
  return readSession(KEYCLOAK_SSO_FAILED_KEY) === 'true';
}

export function clearKeycloakSsoFailure(): void {
  removeSession(KEYCLOAK_SSO_FAILED_KEY);
}

/**
 * Leaves for Keycloak's sign-in page. The language and theme shown to the visitor are kept for the
 * way back, as the page reloads there, so an account the exchange creates starts with them.
 */
export function startKeycloakSso(returnUrl = window.location.href, preferences: SignUpPreferences = {}): void {
  writeSession(KEYCLOAK_SSO_ATTEMPT_KEY, 'pending');
  writeSession(KEYCLOAK_SSO_PREFERENCES_KEY, JSON.stringify(preferences));
  clearKeycloakSsoFailure();
  const loginUrl = `${KEYCLOAK_SSO_START_URL}?rd=${encodeURIComponent(returnUrl)}`;
  window.location.assign(loginUrl);
}

/**
 * The query of the Keycloak exchange (`language=fr&theme=light`, or empty): the preferences kept
 * by `startKeycloakSso`, read once. Only values the app offers are sent, whatever the storage holds.
 */
export function takeKeycloakSsoPreferencesQuery(): string {
  const stored = readSession(KEYCLOAK_SSO_PREFERENCES_KEY);
  removeSession(KEYCLOAK_SSO_PREFERENCES_KEY);
  let preferences: Record<string, unknown> = {};
  try {
    preferences = (JSON.parse(stored ?? '{}') as Record<string, unknown> | null) ?? {};
  } catch {
    // Unreadable: the account defaults apply
  }
  const query = new URLSearchParams();
  const language = LANGUAGES.find((supported) => supported === preferences.language);
  if (language) query.set('language', language);
  if (preferences.theme === 'light' || preferences.theme === 'dark') query.set('theme', preferences.theme);
  return query.toString();
}

// Base API utilities for making authenticated requests

import type { ApiErrorTranslationKey } from '../../utils/translations.apiErrors';
import { isApiErrorTranslationKey } from '../../utils/apiErrorTranslationKeys';
import { requestAppStatusCheck } from '../../utils/appStatusCheck';
import { CONTENT_UNLOCK_HEADER, getContentUnlockToken } from './contentUnlockToken';

export type AuthFetchFunction = (url: string, options?: RequestInit) => Promise<Response>;
export type GetAccessTokenFunction = () => string | null;

interface ApiErrorPayload {
  error?: unknown;
  message?: unknown;
  details?: unknown;
  code?: unknown;
}

const messageFromUnknown = (value: unknown): string | null => {
  if (typeof value === 'string' && value.trim()) {
    return value.trim();
  }

  if (Array.isArray(value)) {
    const messages = value
      .map(messageFromUnknown)
      .filter((message): message is string => Boolean(message));
    return messages.length > 0 ? messages.join(', ') : null;
  }

  if (value && typeof value === 'object') {
    const messages = Object.values(value)
      .map(messageFromUnknown)
      .filter((message): message is string => Boolean(message));
    return messages.length > 0 ? messages.join(', ') : null;
  }

  return null;
};

/**
 * Safe JSON parsing helper that handles various response types
 */
export const safeJsonParse = async <T = unknown>(response: Response | undefined | null): Promise<T | null> => {
  try {
    if (!response) return null;
    if (typeof response.json === 'function') {
      return await response.json() as T;
    }
    const text = await response.text();
    return text ? JSON.parse(text) as T : null;
  } catch {
    return null;
  }
};

/** The message of a parsed JSON error body: NestJS's `message` (a string or a list), then `error`, then `details`. */
const messageFromPayload = (payload: unknown): string | null => {
  if (typeof payload === 'string') {
    return messageFromUnknown(payload);
  }
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return null;
  }

  const { message, error, details } = payload as ApiErrorPayload;
  return messageFromUnknown(message) || messageFromUnknown(error) || messageFromUnknown(details);
};

/** The translation key for the API's error `code` (`apiError_<CODE>`), when the app knows that code. */
const codeKeyFromPayload = (payload: unknown): ApiErrorTranslationKey | null => {
  if (!payload || typeof payload !== 'object') {
    return null;
  }
  const { code } = payload as ApiErrorPayload;
  if (typeof code !== 'string') {
    return null;
  }
  const key = `apiError_${code}`;
  return isApiErrorTranslationKey(key) ? key : null;
};

/** The translation key of a failed request's error `code` (`apiError_<CODE>`), when the app knows that code. */
export const readApiErrorKey = async (response: Response | undefined | null): Promise<ApiErrorTranslationKey | null> => {
  if (!response) {
    return null;
  }
  const jsonResponse = typeof response.clone === 'function' ? response.clone() : response;
  return codeKeyFromPayload(await safeJsonParse<unknown>(jsonResponse));
};

const isJsonText = (text: string): boolean => {
  try {
    JSON.parse(text);
    return true;
  } catch {
    return false;
  }
};

/** A page from a proxy or server error handler rather than a message meant for the user. */
const isMarkup = (text: string, response: Response): boolean => {
  const contentType = response.headers?.get?.('content-type') ?? '';
  return /html|xml/i.test(contentType) || text.startsWith('<');
};

const readBodyText = async (response: Response): Promise<string> => {
  try {
    const textResponse = typeof response.clone === 'function' ? response.clone() : response;
    return typeof textResponse.text === 'function' ? (await textResponse.text()).trim() : '';
  } catch {
    return '';
  }
};

/**
 * What to show for a failed request, for the screen to translate with `t`: the translation key of the API's
 * error `code` (`apiError_<CODE>`, see docs/architecture.md), else the API's own message (which `t` passes
 * through unchanged), else `fallback`, a translation key. JSON bodies without a known code or a usable
 * message, empty bodies and HTML pages all give the fallback; only a plain-text body is shown as written.
 */
export const readApiErrorMessage = async (
  response: Response | undefined | null,
  fallback: string
): Promise<string> => {
  if (!response) {
    return fallback;
  }

  const jsonResponse = typeof response.clone === 'function' ? response.clone() : response;
  const payload = await safeJsonParse<unknown>(jsonResponse);
  if (payload !== null) {
    return codeKeyFromPayload(payload) || messageFromPayload(payload) || fallback;
  }

  const text = await readBodyText(response);
  if (!text || isMarkup(text, response) || isJsonText(text)) {
    return fallback;
  }
  return text;
};

/** The app sends JSON as text; any other body (FormData, Blob, ArrayBuffer, URLSearchParams, a stream) is not JSON. */
const isJsonBody = (body: RequestInit['body']): boolean => body === undefined || body === null || typeof body === 'string';

/** Only same-origin `/api` requests may carry the bearer token and content unlock header. */
export const isApiUrl = (url: string): boolean => {
  if (url.startsWith('/api') && (url.length === 4 || url[4] === '/' || url[4] === '?')) {
    return true;
  }
  try {
    const origin = globalThis.location?.origin;
    if (!origin || origin === 'null') return false;
    const parsed = new URL(url, origin);
    return parsed.origin === origin && (parsed.pathname === '/api' || parsed.pathname.startsWith('/api/'));
  } catch {
    return false;
  }
};

/**
 * The headers of an authenticated request: the caller's own, then `Content-Type: application/json` when the
 * caller set no content type and the body is JSON text (or there is none), then the bearer token. Other bodies
 * keep the type the browser gives them: a FormData its multipart boundary, a Blob its own type, URLSearchParams
 * a form encoding. A JSON type on a multipart body makes the API's JSON parser refuse it before the upload.
 * While the writer's PIN unlock lasts, it goes along too (`X-Content-Unlock`).
 * Credentials are attached only when `url` is omitted or targets Thoughty's own `/api` path.
 */
export const buildAuthHeaders = (
  options: RequestInit,
  token: string | null,
  url?: string,
): Record<string, string> => {
  const headers: Record<string, string> = options.headers instanceof Headers || Array.isArray(options.headers)
    ? Object.fromEntries(new Headers(options.headers).entries())
    : { ...options.headers };
  const hasContentType = Object.keys(headers).some((name) => name.toLowerCase() === 'content-type');
  if (!hasContentType && isJsonBody(options.body)) {
    headers['Content-Type'] = 'application/json';
  }
  if (token && (url === undefined || isApiUrl(url))) {
    headers.Authorization = `Bearer ${token}`;
    const unlockToken = getContentUnlockToken();
    if (unlockToken) {
      headers[CONTENT_UNLOCK_HEADER] = unlockToken;
    }
  }
  return headers;
};

/** A `503` may mean an admin just made Thoughty read-only: the app asks for its status again. */
const noticeUnavailable = (response: Response): Response => {
  if (response.status === 503) requestAppStatusCheck();
  return response;
};

/**
 * Creates an authenticated fetch helper using the provided auth functions
 */
export const createAuthFetch = (
  authFetch: AuthFetchFunction | undefined,
  getAccessToken: GetAccessTokenFunction | undefined
) => {
  return async (url: string, options: RequestInit = {}): Promise<Response> => {
    if (typeof authFetch === 'function') {
      const maybeResponse = await authFetch(url, options);
      if (maybeResponse && typeof maybeResponse.ok === 'boolean') {
        return noticeUnavailable(maybeResponse);
      }
    }

    const token = typeof getAccessToken === 'function' ? getAccessToken() : null;
    return noticeUnavailable(await fetch(url, { ...options, headers: buildAuthHeaders(options, token, url) }));
  };
};

export interface ServiceResult<T> {
  data: T | null;
  error: string | null;
}

/** Request options carrying a JSON-serialized body with `application/json` content type. */
export const jsonBody = (body: unknown): Pick<RequestInit, 'headers' | 'body'> => ({
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

/** Unwraps a `ServiceResult` for React Query `queryFn`s, throwing its error key or `fallbackError` when missing. */
export function unwrapServiceResult<T>(result: ServiceResult<T>, fallbackError: string): T {
  if (!result.data) {
    throw new Error(result.error ?? fallbackError);
  }
  return result.data;
}

/** Resolves a JSON request to its data or a readable error, never throwing. */
export async function requestJson<T>(request: Promise<Response>, fallbackError: string): Promise<ServiceResult<T>> {
  try {
    const response = await request;
    if (!response.ok) {
      return { data: null, error: await readApiErrorMessage(response, fallbackError) };
    }

    const data = await safeJsonParse<T>(response);
    return data ? { data, error: null } : { data: null, error: fallbackError };
  } catch (error) {
    console.error(`${fallbackError}:`, error);
    return { data: null, error: fallbackError };
  }
}

/** Resolves a request to `response.ok`, logging and returning `false` on network failure. */
export async function requestOk(request: Promise<Response>, logLabel: string): Promise<boolean> {
  try {
    const response = await request;
    return response?.ok ?? false;
  } catch (error) {
    console.error(`${logLabel}:`, error);
    return false;
  }
}

/** Resolves a JSON request to its parsed body when `response.ok`, otherwise `null` (never throwing). */
export async function requestOptionalJson<T>(request: Promise<Response>, logLabel: string): Promise<T | null> {
  try {
    const response = await request;
    if (!response?.ok) return null;
    return safeJsonParse<T>(response);
  } catch (error) {
    console.error(`${logLabel}:`, error);
    return null;
  }
}

/** Resolves a mutation request to `{ success: true }` or `{ success: false, error? }`, never throwing. */
export async function requestAction(
  request: Promise<Response>,
  fallbackError: string,
  logLabel: string,
  { errorOnCatch = true }: { errorOnCatch?: boolean } = {},
): Promise<{ success: boolean; error?: string }> {
  try {
    const response = await request;
    if (response.ok) {
      return { success: true };
    }
    return { success: false, error: await readApiErrorMessage(response, fallbackError) };
  } catch (error) {
    console.error(`${logLabel}:`, error);
    return errorOnCatch ? { success: false, error: fallbackError } : { success: false };
  }
}

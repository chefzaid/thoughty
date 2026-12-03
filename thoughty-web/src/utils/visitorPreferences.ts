import { LANGUAGES, type Language } from './translations';

export type Theme = 'light' | 'dark';

const LANGUAGE_STORAGE_KEY = 'thoughty.visitorLanguage';
const THEME_STORAGE_KEY = 'thoughty.visitorTheme';
const READING_LANGUAGE_STORAGE_KEY = 'thoughty.readingLanguage';
const LIGHT_SCHEME_QUERY = '(prefers-color-scheme: light)';

/** The interface language a browser language tag names (`es-MX` is Spanish), or null for another language. */
function interfaceLanguageOf(tag: string): Language | null {
  const base = tag.toLowerCase().split('-')[0];
  return LANGUAGES.find((language) => language === base) ?? null;
}

/**
 * The browser's preferred interface language: the first of its languages that is English, French or
 * Spanish (in any region), English when it lists none of them.
 */
export function browserLanguage(
  languages: readonly string[] = globalThis.navigator?.languages ?? [globalThis.navigator?.language ?? ''],
): Language {
  for (const tag of languages) {
    const language = interfaceLanguageOf(tag);
    if (language) return language;
  }
  return 'en';
}

/** The system theme: light when the system asks for it, otherwise dark like the rest of Thoughty. */
export function systemTheme(): Theme {
  return globalThis.matchMedia?.(LIGHT_SCHEME_QUERY).matches ? 'light' : 'dark';
}

/** Calls `onChange` when the system switches between light and dark; returns the cleanup. */
export function watchSystemTheme(onChange: (theme: Theme) => void): () => void {
  const query = globalThis.matchMedia?.(LIGHT_SCHEME_QUERY);
  if (!query) return () => undefined;
  const listener = (event: MediaQueryListEvent) => onChange(event.matches ? 'light' : 'dark');
  query.addEventListener('change', listener);
  return () => query.removeEventListener('change', listener);
}

function readStored(key: string): string | null {
  try {
    return globalThis.localStorage?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

function writeStored(key: string, value: string): void {
  try {
    globalThis.localStorage?.setItem(key, value);
  } catch {
    // Remembering the choice is a convenience; it still applies for this visit.
  }
}

/** The language a visitor picked with the switch on the public pages, or null when they never did. */
export function storedVisitorLanguage(): Language | null {
  const stored = readStored(LANGUAGE_STORAGE_KEY);
  return LANGUAGES.find((language) => language === stored) ?? null;
}

/** The theme a visitor picked with the switch on the public pages, or null when they never did. */
export function storedVisitorTheme(): Theme | null {
  const stored = readStored(THEME_STORAGE_KEY);
  return stored === 'light' || stored === 'dark' ? stored : null;
}

export function rememberVisitorLanguage(language: Language): void {
  writeStored(LANGUAGE_STORAGE_KEY, language);
}

export function rememberVisitorTheme(theme: Theme): void {
  writeStored(THEME_STORAGE_KEY, theme);
}

/**
 * The language the reader last asked a public page in (a language link, or `?lang=` in the address), for
 * this tab: kept for its visit only, so a new visit goes back to their own language. Null when they asked none.
 */
export function storedReadingLanguage(): Language | null {
  let stored: string | null = null;
  try {
    stored = globalThis.sessionStorage?.getItem(READING_LANGUAGE_STORAGE_KEY) ?? null;
  } catch {
    // Not readable here: the language asked for applies until the page is left
  }
  return LANGUAGES.find((language) => language === stored) ?? null;
}

export function rememberReadingLanguage(language: Language): void {
  try {
    globalThis.sessionStorage?.setItem(READING_LANGUAGE_STORAGE_KEY, language);
  } catch {
    // Remembering it is a convenience; it still applies until the page is left.
  }
}

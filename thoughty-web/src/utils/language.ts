import type { Language } from './translations';

/** The UI languages are English and French; anything else falls back to English. */
export function resolveLanguage(language: string | undefined): Language {
  return language === 'fr' ? 'fr' : 'en';
}

/** The interface language a translation function writes in (its `languageCode`), for a component given `t` alone. */
export function translationLanguage(t: (key: string) => string): Language {
  return resolveLanguage(t('languageCode'));
}

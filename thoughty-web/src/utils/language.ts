import { LANGUAGES, type Language } from './translations';

/** The UI languages are English, French and Spanish; anything else falls back to English. */
export function resolveLanguage(language: string | undefined): Language {
  return LANGUAGES.find((supported) => supported === language) ?? 'en';
}

/** Each interface language as its pickers show it: its short code and its name in its own language, with its flag. */
export const LANGUAGE_CHOICES: readonly { readonly code: Language; readonly short: string; readonly name: string; readonly flag: string }[] = [
  { code: 'en', short: 'EN', name: 'English', flag: '/flags/gb.svg' },
  { code: 'fr', short: 'FR', name: 'Français', flag: '/flags/fr.svg' },
  { code: 'es', short: 'ES', name: 'Español', flag: '/flags/es.svg' },
];

/** The interface language a translation function writes in (its `languageCode`), for a component given `t` alone. */
export function translationLanguage(t: (key: string) => string): Language {
  return resolveLanguage(t('languageCode'));
}

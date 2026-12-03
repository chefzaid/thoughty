/**
 * The languages the help screenshots are taken in, shared by `shots.ts` (one describe group per language) and
 * `playwright.help.config.ts` (one project per language). Plain data, so the config can import it without
 * loading Playwright's `test`.
 */
export const SHOT_LANGUAGES = {
  en: { name: 'English', locale: 'en-US', posix: 'en_US' },
  fr: { name: 'French', locale: 'fr-FR', posix: 'fr_FR' },
  es: { name: 'Spanish', locale: 'es-ES', posix: 'es_ES' },
} as const;

export type ShotLanguage = keyof typeof SHOT_LANGUAGES;

/** A describe group's title, which each language's project selects with its `grep`. */
export const shotGroupTitle = (language: ShotLanguage) => `help screenshots in ${SHOT_LANGUAGES[language].name}`;

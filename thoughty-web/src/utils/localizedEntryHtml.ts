import { DEFAULT_PAGE_LANGUAGE, PAGE_LANGUAGES, type PageLanguage } from '../types/navigation.ts';

/**
 * The languages whose public pages have a path prefix (`/fr/`, `/es/`), each with its own copy of the app's
 * `index.html`, so what a page says before the app runs (its language and its search description, read by
 * crawlers and link previews) is already in the language of its address.
 */
export const LOCALIZED_ENTRY_LANGUAGES = PAGE_LANGUAGES.filter((language) => language !== DEFAULT_PAGE_LANGUAGE);

/** Where the build writes the `index.html` of a language, relative to the build folder. */
export const entryHtmlFile = (language: PageLanguage): string => `${language}/index.html`;

/** The language of the `index.html` a path is answered with: the language of its prefix, else English. */
export function entryLanguageForPath(pathname: string): PageLanguage {
  const prefix = pathname.split('/')[1] ?? '';
  return LOCALIZED_ENTRY_LANGUAGES.find((language) => language === prefix) ?? DEFAULT_PAGE_LANGUAGE;
}

/**
 * The search description of `index.html` in each language: the presentation page's headline. It is written here,
 * not read from the app's translations, because the build reads this file outside the app; a test keeps the two equal.
 */
export const ENTRY_DESCRIPTIONS: Readonly<Record<PageLanguage, string>> = {
  en: 'A private journal that becomes your life story.',
  fr: 'Un journal privé qui devient l’histoire de votre vie.',
  es: 'Un diario privado que se convierte en la historia de tu vida.',
};

const escapeAttribute = (value: string) =>
  value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

/** The app's `index.html` in `language`: its `<html lang>` and its search description, the presentation page's headline. */
export function localizeEntryHtml(html: string, language: PageLanguage): string {
  const description = escapeAttribute(ENTRY_DESCRIPTIONS[language]);
  return html
    .replace(/<html lang="[^"]*">/, `<html lang="${language}">`)
    .replace(/<meta name="description" content="[^"]*"\s*\/?>/, `<meta name="description" content="${description}" />`);
}

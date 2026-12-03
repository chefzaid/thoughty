import { LANGUAGES, type Language } from '../../utils/translations';
import { resolveLanguage } from '../../utils/language';

export type AnnouncementKind = 'info' | 'warning';

type AnnouncementTexts = Readonly<Record<Language, string>>;

/**
 * The language a reader reads an announcement in. An admin writes it in English, French and Spanish, any of them
 * left empty: a reader whose language is empty reads the English, else the first other language written.
 */
export function announcementLanguage(texts: AnnouncementTexts, language: string | undefined): Language {
  const order = [resolveLanguage(language), 'en', ...LANGUAGES] as const;
  return order.find((code) => texts[code].trim()) ?? 'en';
}

/** An announcement's text as a reader in `language` reads it (`announcementLanguage`). */
export function announcementText(texts: AnnouncementTexts, language: string | undefined): string {
  return texts[announcementLanguage(texts, language)].trim();
}

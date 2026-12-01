import { resolveLanguage } from '../../utils/language';

export type AnnouncementKind = 'info' | 'warning';

/** An announcement's text in the reader's language, or the other one when theirs is empty. */
export function announcementText(texts: { readonly en: string; readonly fr: string }, language: string | undefined): string {
  return resolveLanguage(language) === 'fr' ? texts.fr.trim() || texts.en.trim() : texts.en.trim() || texts.fr.trim();
}

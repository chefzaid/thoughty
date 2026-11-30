import { resolveLanguage } from '../../utils/language';

/** When a draft was saved, in the reader's language: the time alone for today, else the date too. */
export function formatDraftTime(updatedAt: string, language: string, now = new Date()): string {
  const saved = new Date(updatedAt);
  const today = saved.toDateString() === now.toDateString();
  const options: Intl.DateTimeFormatOptions = today
    ? { hour: 'numeric', minute: '2-digit' }
    : { dateStyle: 'medium', timeStyle: 'short' };
  // Another value than the app's languages reads as English, never as the browser's language
  return new Intl.DateTimeFormat(resolveLanguage(language), options).format(saved);
}

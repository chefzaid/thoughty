import type { Language } from '../../utils/translations';

/** A session's or account event's moment in the interface language, medium date and short time; an unreadable value as given. */
export function formatSessionDate(value: string, language: Language): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat(language, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

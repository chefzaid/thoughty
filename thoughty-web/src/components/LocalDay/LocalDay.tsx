import { longDayName } from '../../utils/calendarNames';
import { writersDayOf } from '../../utils/entryDate';
import type { Language } from '../../utils/translations';

interface LocalDayProps {
  /** A moment, such as a comment's `createdAt`. */
  readonly instant: string;
  readonly language: Language;
}

/**
 * The reader's own day of a moment, written out in the app language ("July 20, 2026", « 20 juillet 2026 »), with the
 * day kept in `dateTime`: a comment written at 00:30 in Paris reads as that day, not the UTC one before it.
 */
function LocalDay({ instant, language }: LocalDayProps) {
  const day = writersDayOf(instant);
  return <time dateTime={day}>{longDayName(day, language)}</time>;
}

export default LocalDay;

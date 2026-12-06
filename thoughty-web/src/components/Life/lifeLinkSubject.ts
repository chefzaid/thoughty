import type { LifeEntryLink } from '../../services/api';
import type { TranslationFunction } from '../../types';
import type { Language } from '../../utils/translations';
import { lifePeriodText } from './lifeStatsFormat';

/** What a link's entry is about, in a line: a value's metric and period (Happiness · March 2026), or a log's item (Trips › Lisbon). */
export function linkSubject(link: LifeEntryLink, language: Language, t: TranslationFunction): string {
  if (link.metricName !== null && link.frequency !== null && link.period !== null) {
    return `${link.metricName} · ${lifePeriodText(link.frequency, link.period, language, t)}`;
  }
  return `${link.logName ?? ''} › ${link.logItemTitle ?? ''}`;
}

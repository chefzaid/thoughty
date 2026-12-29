import type { TranslationFunction } from '../../types';

/** Relative countdown label for an upcoming planned item: Today, Tomorrow, or In N days. */
export function upcomingCountdownText(daysUntil: number, t: TranslationFunction): string {
  if (daysUntil <= 0) return t('lifeUpcomingToday');
  if (daysUntil === 1) return t('lifeUpcomingTomorrow');
  return t('lifeUpcomingInDays', { days: daysUntil });
}

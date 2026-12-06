import type { LifeMetric, Person } from '../../services/api';
import type { TranslationFunction } from '../../types';

/**
 * What a counter counts, in words: its tags (`#friends`), its people by name and its groups, each kind on its own, as
 * one sentence (Counts your entries: tagged #friends · mentioning Marie · mentioning someone in Family). Empty for any
 * other metric. A person no longer among the writer's people is left out.
 */
export function counterSourcesText(
  metric: Pick<LifeMetric, 'type' | 'counterTags' | 'counterPersonIds' | 'counterGroups'>,
  people: readonly Pick<Person, 'id' | 'name'>[],
  t: TranslationFunction,
): string {
  if (metric.type !== 'counter') return '';
  const names = metric.counterPersonIds.flatMap((id) => people.filter((person) => person.id === id).map((person) => person.name));
  const parts = [
    metric.counterTags.length > 0 ? t('lifeCounterSourceTags', { tags: metric.counterTags.map((tag) => `#${tag}`).join(', ') }) : '',
    names.length > 0 ? t('lifeCounterSourcePeople', { people: names.join(', ') }) : '',
    metric.counterGroups.length > 0 ? t('lifeCounterSourceGroups', { groups: metric.counterGroups.join(', ') }) : '',
  ].filter(Boolean);
  return parts.length > 0 ? t('lifeCounterCountsWhat', { sources: parts.join(' · ') }) : t('lifeCounterCountsNothing');
}

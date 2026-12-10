import { useCallback, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';

import { useAuthenticatedService } from '../../hooks/useAuthenticatedService';
import { createPeopleService } from '../../services/api';
import type { TranslationFunction } from '../../types';
import { writersToday } from '../../utils/entryDate';
import type { LifeScoreSpan } from './lifeAreaScores';
import { journalFirstDay, journalSeries, metricSeries, peopleSeries, type CorrelationSeries } from './lifeCorrelations';
import { useLifeAreas, useLifeInputs } from './useLife';
import { useLifeAreasValues } from './useLifeAreasValues';
import { useJournalStats } from './useLifeDashboards';

/** The series the correlations page compares, with how they are named, once they are read. */
export interface LifeCorrelationData {
  /** The metrics' series in the writer's order of areas, then the journal's. */
  readonly series: readonly CorrelationSeries[];
  /** A series' name within its group: the metric's, or the journal's own ("Mood", "Entries tagged work"). */
  readonly shortName: (series: CorrelationSeries) => string;
  /** A series' name anywhere: a metric's with its area ("Sleep (🏃 Health)"). */
  readonly fullName: (series: CorrelationSeries) => string;
  /** A tracked area's name with its icon. */
  readonly areaName: (areaId: number | null) => string;
  readonly areaIds: readonly number[];
  readonly ready: boolean;
  /** The areas could not be read: nothing is compared. */
  readonly failed: boolean;
  /** The journal's statistics could not be read: only the metrics are compared. */
  readonly journalFailed: boolean;
}

/**
 * The series of `/life/correlations` by period of `span` (ADR 0029 › Correlations): every tracked area's values, read
 * as the areas' pages read them, the journal's statistics as the dashboards read them, and the most mentioned people's
 * months, on the writer's day. People who cannot be read are left out without a word: the rest is still compared.
 */
export function useLifeCorrelations(span: LifeScoreSpan, t: TranslationFunction): LifeCorrelationData {
  const today = writersToday();
  const areas = useLifeAreas();
  const inputs = useLifeInputs();
  const stats = useJournalStats(true);
  const peopleService = useAuthenticatedService(createPeopleService);
  const mentioned = useQuery({
    queryKey: ['people', 'mentionsByMonth', today],
    queryFn: async () => {
      const result = await peopleService.mentionsByMonth(today);
      if (!result.data) throw new Error(result.error ?? 'personMentionsFailed');
      return result.data.people;
    },
  });
  const tracked = useMemo(() => (areas.data?.areas ?? []).filter((area) => !area.archived), [areas.data]);
  const metrics = useMemo(() => inputs.data?.metrics ?? [], [inputs.data]);
  const areaIds = useMemo(
    () => tracked.filter((area) => metrics.some((metric) => metric.areaId === area.id && !metric.archived)).map((area) => area.id),
    [metrics, tracked],
  );
  const read = useLifeAreasValues(areaIds, today);
  const ready = read.ready && !stats.isPending && !mentioned.isPending;
  const series = useMemo(() => (ready
    ? [
      ...metricSeries(tracked, metrics, read.values, span),
      ...(stats.data ? journalSeries(stats.data, span, today) : []),
      ...(stats.data && mentioned.data ? peopleSeries(mentioned.data, journalFirstDay(stats.data), span, today) : []),
    ]
    : []), [mentioned.data, metrics, read.values, ready, span, stats.data, today, tracked]);

  const areaName = useCallback((areaId: number | null) => {
    const area = tracked.find((each) => each.id === areaId);
    return area ? [area.icon, area.name].filter(Boolean).join(' ') : '';
  }, [tracked]);
  const shortName = useCallback((each: CorrelationSeries) => {
    if (each.source === 'metric') return each.name;
    if (each.source === 'person') return t('lifeCorrelationsPerson', { name: each.name });
    return each.source === 'tag' ? t('lifeCorrelationsTag', { tag: each.name }) : t(`lifeCorrelations_${each.source}`);
  }, [t]);
  const fullName = useCallback(
    (each: CorrelationSeries) => (each.source === 'metric' ? t('lifeCorrelationsNamed', { name: each.name, area: areaName(each.areaId) }) : shortName(each)),
    [areaName, shortName, t],
  );
  return { series, shortName, fullName, areaName, areaIds: tracked.map((area) => area.id), ready, failed: read.failed, journalFailed: stats.isError };
}

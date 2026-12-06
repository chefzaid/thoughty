import { useMemo } from 'react';

import type { LifeAreaDetail, LifeMetric, LifeValue } from '../../services/api';
import type { TranslationFunction } from '../../types';
import { writersToday } from '../../utils/entryDate';
import { useLifeEraList } from '../LifeEras/useLifeEras';
import { withCalculatedValues } from './lifeFormulaEval';
import { rollupMetrics, rollupValues, type LifeRollup } from './lifeRollups';
import { lifeSources } from './lifeSources';
import { stateSpansOf } from './lifeStateSpans';
import { lifeCellKey } from './lifeValues';
import { useLifeAreas, useLifeInputs, useLifeValues } from './useLife';

/**
 * An area's values as its page shows them (ADR 0031, slice 10): the values read, with the other areas' metrics its
 * formulas read; its formulas' worked out from them; and the roll-ups of its daily and weekly metrics into months and
 * years, shown as metrics of their own (`shownMetrics`); the writer's state spans are what `share` reads. `readValues`
 * keeps the other areas' values, for a formula's preview; `shownValues` holds the area's own and its roll-ups', for the
 * grids and the scores.
 */
export function useLifeAreaValues(areaId: number, detail: LifeAreaDetail | undefined, t: TranslationFunction) {
  const values = useLifeValues(areaId);
  const inputs = useLifeInputs();
  const areas = useLifeAreas();
  const { eras } = useLifeEraList();
  const spans = useMemo(() => stateSpansOf(eras), [eras]);
  const sources = useMemo(
    () => lifeSources(areaId, detail?.metrics ?? [], inputs.data, areas.data?.areas),
    [areaId, areas.data, detail?.metrics, inputs.data],
  );
  const readValues = useMemo(
    () => (detail && values.data ? withCalculatedValues(detail.area, sources.metrics, values.data, writersToday(), sources.areas, spans) : undefined),
    [detail, sources, spans, values.data],
  );
  const shownMetrics = useMemo<readonly LifeMetric[]>(() => {
    const own = detail?.metrics ?? [];
    const named = (metric: LifeMetric, rollup: LifeRollup, into: 'month' | 'year') =>
      t(into === 'month' ? 'lifeRollupMonth' : 'lifeRollupYear', { name: metric.name, rollup: t(`lifeRollup_${rollup}`).toLocaleLowerCase() });
    return [...own, ...rollupMetrics(own, named)];
  }, [detail?.metrics, t]);
  const shownValues = useMemo(() => {
    if (!readValues || !detail) return undefined;
    const own = new Set(detail.metrics.map((metric) => metric.id));
    const shown = new Map([...readValues].filter(([, value]) => own.has(value.metricId)));
    const rollups = shownMetrics.filter((metric) => metric.rollupOf);
    for (const value of rollupValues(rollups, detail.metrics, shown.values())) shown.set(lifeCellKey(value.metricId, value.period), value);
    return shown as ReadonlyMap<string, LifeValue>;
  }, [detail, readValues, shownMetrics]);
  return { values, sources, shownMetrics, shownValues, readValues };
}

import { useMemo } from 'react';

import type { TranslationFunction } from '../../types';
import { writersToday } from '../../utils/entryDate';
import { useLifeEraList } from '../LifeEras/useLifeEras';
import { areaChartContext, type LifeChartContext } from './lifeChartContext';
import { useLifeEvents } from './useLifeEvents';

/** An area's state spans and life events for its charts, read once for the app (the eras' and the events' queries). */
export function useLifeChartContext(areaId: number, t: TranslationFunction): LifeChartContext {
  const { eras } = useLifeEraList();
  const events = useLifeEvents();
  const today = writersToday();
  return useMemo(() => areaChartContext(areaId, eras, events.data?.events ?? [], today, t), [areaId, eras, events.data, today, t]);
}

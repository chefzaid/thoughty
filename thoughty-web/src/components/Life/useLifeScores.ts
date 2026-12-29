import { useMemo } from 'react';

import type { LifeMetric } from '../../services/api';
import { writersToday } from '../../utils/entryDate';
import { isScored, lifeScoreBoard, type LifeScoreBoard, type LifeScoreSpan } from './lifeAreaScores';
import { useLifeAreas, useLifeInputs } from './useLife';
import { useLifeAreasValues } from './useLifeAreasValues';

/** The writer's area and life scores, by span, worked out once the values they read are in. */
export interface LifeScoreData {
  /** The board of a span: every area's scores and the life score, by period. */
  readonly boardOf: (span: LifeScoreSpan) => LifeScoreBoard;
  /** Some metric of an area tracked has a score. */
  readonly scored: boolean;
  readonly ready: boolean;
  readonly failed: boolean;
}

/**
 * The area scores and the life score (ADR 0029 › Area scores and dashboards) on the writer's day: the values of every
 * tracked area with a metric that has a score, read as the areas' pages read them, and each span's board worked out the
 * first time it is asked for.
 */
export function useLifeScoreData(enabled = true, options?: { readonly excludeSensitive?: boolean }): LifeScoreData {
  const excludeSensitive = options?.excludeSensitive ?? false;
  const today = writersToday();
  const areas = useLifeAreas();
  const inputs = useLifeInputs();
  const metrics = useMemo<readonly LifeMetric[]>(() => inputs.data?.metrics ?? [], [inputs.data]);
  const tracked = useMemo(
    () => (areas.data?.areas ?? []).filter((area) => !area.archived && (!excludeSensitive || !area.sensitive)),
    [areas.data, excludeSensitive],
  );
  const areaIds = useMemo(
    () => tracked.filter((area) => metrics.some((metric) => metric.areaId === area.id && isScored(metric))).map((area) => area.id),
    [metrics, tracked],
  );
  const read = useLifeAreasValues(areaIds, today, enabled);
  const boardOf = useMemo(() => {
    const boards = new Map<LifeScoreSpan, LifeScoreBoard>();
    return (span: LifeScoreSpan) => {
      let board = boards.get(span);
      if (!board) {
        board = lifeScoreBoard(tracked, metrics, read.values, span, today);
        boards.set(span, board);
      }
      return board;
    };
  }, [metrics, read.values, today, tracked]);
  return { boardOf, scored: areaIds.length > 0, ready: read.ready, failed: read.failed };
}

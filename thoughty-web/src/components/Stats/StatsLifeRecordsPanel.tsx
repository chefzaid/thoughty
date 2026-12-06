import { useMemo } from 'react';
import { Link } from 'react-router-dom';

import { latestRecord, recordText } from '../Life/lifeRecords';
import { lifeMetricStats } from '../Life/lifeStats';
import { useLifeAreas, useLifeInputs } from '../Life/useLife';
import { useLifeAreasValues } from '../Life/useLifeAreasValues';
import type { LifeMetric } from '../../services/api';
import { getLifeAreaPath } from '../../types/navigation';
import { writersToday } from '../../utils/entryDate';
import type { Language } from '../../utils/translations';
import './StatsGoals.css';

type Translate = (key: string, params?: Record<string, string | number>) => string;

interface StatsLifeRecordsPanelProps {
  readonly themeClass: 'light' | 'dark';
  readonly language: Language;
  readonly t: Translate;
}

/** A record is shown here when the latest period ranks this high among its metric's. */
const TOP_RANKS = 3;
/** Ranked metrics: tracked monthly, quarterly or yearly, and one way better (`latestRecord` says which rank). */
const RANKED = new Set<LifeMetric['frequency']>(['month', 'quarter', 'year']);

/**
 * Life tracking's personal records beside the journal's (ADR 0029 › Area scores and dashboards): the metrics whose
 * latest period is among their three best ("November 2026: your 2nd best month of 84"), each a link to its area. Stats
 * leaves it out in quiet mode, as it does the goals.
 */
export default function StatsLifeRecordsPanel({ themeClass, language, t }: StatsLifeRecordsPanelProps) {
  const today = writersToday();
  const areas = useLifeAreas();
  const inputs = useLifeInputs();
  const tracked = useMemo(() => (areas.data?.areas ?? []).filter((area) => !area.archived), [areas.data]);
  const all = useMemo(() => inputs.data?.metrics ?? [], [inputs.data]);
  const ranked = useMemo(
    () => all.filter((metric) => !metric.archived && metric.direction !== 'neutral' && RANKED.has(metric.frequency) && tracked.some((area) => area.id === metric.areaId)),
    [all, tracked],
  );
  const areaIds = useMemo(() => [...new Set(ranked.map((metric) => metric.areaId))].sort((left, right) => left - right), [ranked]);
  const read = useLifeAreasValues(areaIds, today);
  const records = useMemo(() => {
    if (!read.ready) return [];
    return ranked.flatMap((metric) => {
      const area = tracked.find((each) => each.id === metric.areaId)!;
      const record = latestRecord(lifeMetricStats(area, metric, all.filter((each) => each.areaId === area.id), read.values, today).current);
      return record && record.rank <= TOP_RANKS ? [{ metric, area, record }] : [];
    }).sort((left, right) => left.record.rank - right.record.rank);
  }, [all, ranked, read.ready, read.values, today, tracked]);
  if (ranked.length === 0) return null;
  return (
    <section className={`chart-card goal-card ${themeClass}`} aria-labelledby="life-records-stats-heading">
      <h2 id="life-records-stats-heading">{t('lifeRecordsStatsTitle')}</h2>
      <p className="goal-hint">{t('lifeRecordsStatsHelp')}</p>
      {read.ready && records.length === 0 && <p className="goal-hint">{t('lifeRecordsStatsEmpty')}</p>}
      {records.length > 0 && (
        <ul className="goal-list">
          {records.map(({ metric, area, record }) => (
            <li key={metric.id} className="goal-list-item">
              <p className="goal-target"><Link to={getLifeAreaPath(area.id)}>{`${area.name} › ${metric.name}`}</Link></p>
              <p className="goal-hint privacy-text">{recordText(metric, record, language, t)}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

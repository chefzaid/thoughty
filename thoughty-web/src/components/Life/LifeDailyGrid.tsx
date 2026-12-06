import { useState, type ReactNode } from 'react';

import type { LifeMetric } from '../../services/api';
import type { TranslationFunction } from '../../types';
import type { Language } from '../../utils/translations';
import LifeValueGrid, { type GridCell } from './LifeValueGrid';
import type { GridEditing } from './useLifeGridEditing';
import { metricCaption } from './lifeMetricSummary';
import { dayPeriod, daysInMonth, shiftMonth } from './lifePeriods';
import { FIRST_LIFE_YEAR, LAST_LIFE_YEAR } from './lifeValues';

interface LifeDailyGridProps {
  readonly metrics: readonly LifeMetric[];
  /** The writer's day, `YYYY-MM-DD`: its month is shown first. */
  readonly today: string;
  readonly language: Language;
  readonly cellOf: (metric: LifeMetric, period: string, label: string) => GridCell;
  readonly onSave: (cell: GridCell, text: string) => Promise<string | null>;
  /** The notes of the cell last used, and writing one, under the grid. */
  readonly cellTools?: (cell: GridCell) => ReactNode;
  readonly notedLabel?: string;
  /** Pasting a block, filling and taking either back. */
  readonly editing?: GridEditing;
  /** The legends of the metrics, under the grid. */
  readonly legends: ReactNode;
  readonly t: TranslationFunction;
}

/**
 * The daily metrics, one month at a time: a row for each day of the month and a column for each metric, so a day's
 * values are filled across and a metric's down. The month buttons move a month back or on.
 */
function LifeDailyGrid({ metrics, today, language, cellOf, onSave, cellTools, notedLabel, editing, legends, t }: LifeDailyGridProps) {
  const [shown, setShown] = useState(() => ({ year: Number(today.slice(0, 4)), month: Number(today.slice(5, 7)) }));
  const { year, month } = shown;
  const date = (day: number) => new Date(Date.UTC(year, month - 1, day));
  const dayName = (day: number, style: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(language, { ...style, timeZone: 'UTC' }).format(date(day));
  const monthTitle = new Intl.DateTimeFormat(language, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(date(1));
  const move = (by: number) => setShown(shiftMonth(year, month, by));
  const first = year === FIRST_LIFE_YEAR && month === 1;
  const last = year === LAST_LIFE_YEAR && month === 12;

  const rows = Array.from({ length: daysInMonth(year, month) }, (_, index) => {
    const day = index + 1;
    const full = dayName(day, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    return {
      key: String(day),
      header: dayName(day, { weekday: 'short', day: 'numeric' }),
      fullHeader: full,
      cells: metrics.map((metric) => cellOf(metric, dayPeriod(year, month, day), full)),
    };
  });

  return (
    <div className="life-grid-block">
      <div className="life-month-nav">
        <button type="button" className="life-icon-button" onClick={() => move(-1)} disabled={first} aria-label={t('lifePreviousMonth')} title={t('lifePreviousMonth')}>
          <span className="codicon codicon-chevron-left" aria-hidden="true" />
        </button>
        <h3 className="life-month-title" aria-live="polite">{monthTitle}</h3>
        <button type="button" className="life-icon-button" onClick={() => move(1)} disabled={last} aria-label={t('lifeNextMonth')} title={t('lifeNextMonth')}>
          <span className="codicon codicon-chevron-right" aria-hidden="true" />
        </button>
      </div>
      <LifeValueGrid
        caption={`${t('lifeDailyMetrics')}, ${monthTitle}`}
        cornerLabel={t('lifeDay')}
        columns={metrics.map((metric) => ({ key: String(metric.id), label: metricCaption(metric, t) }))}
        rows={rows}
        onSave={onSave}
        cellTools={cellTools}
        notedLabel={notedLabel}
        editing={editing}
      />
      {legends}
    </div>
  );
}

export default LifeDailyGrid;

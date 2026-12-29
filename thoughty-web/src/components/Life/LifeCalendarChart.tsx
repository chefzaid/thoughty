import { useId, useState, type CSSProperties } from 'react';

import type { TranslationFunction } from '../../types';
import type { LifeCalendarData } from './lifeCalendarChart';
import { heatClass } from './lifeHeat';
import { LifeTableScroll } from './LifeScoreTables';

interface LifeCalendarChartProps {
  readonly data: LifeCalendarData;
  /** The id of a heading outside that names it (a dashboard widget's): it then has no heading of its own. */
  readonly labelledBy?: string;
  readonly t: TranslationFunction;
}

/**
 * A 1-year daily calendar heatmap for a daily metric on a dashboard widget (ADR 0029 › Area scores and dashboards),
 * shaded with the grids' colour-blind-safe heat palette, respecting the writer's week start, privacy blur, and offering
 * a **Show as table** toggle with every recorded day and its value.
 */
function LifeCalendarChart({ data, labelledBy, t }: LifeCalendarChartProps) {
  const id = useId();
  const [showTable, setShowTable] = useState(false);
  const { title, subtitle, fromLabel, toLabel, weekdayLabels, monthLabels, weeks, rows } = data;
  const titleId = labelledBy ?? `${id}-title`;
  const summary = t('lifeCalendarSummary', { name: title, count: rows.length, from: fromLabel, to: toLabel });

  return (
    <div className="life-chart">
      <div className="life-section-header">
        {labelledBy ? <span className="life-muted">{subtitle}</span> : <h3 id={titleId} className="life-group-title">{title}</h3>}
        <button type="button" className="life-button" aria-pressed={showTable} onClick={() => setShowTable((shown) => !shown)}>
          {t('lifeChartTable')}
        </button>
      </div>
      {showTable ? (
        <LifeTableScroll label={title}>
          <table className="life-grid life-scores-table" aria-labelledby={titleId}>
            <thead>
              <tr>
                <th scope="col">{t('lifeCalendarDay')}</th>
                <th scope="col">{t('lifeExportValue')}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.day}>
                  <th scope="row">{row.label}</th>
                  <td className="privacy-text">{row.text}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </LifeTableScroll>
      ) : (
        <div className="life-calendar" role="img" aria-labelledby={titleId} aria-describedby={`${id}-summary`}>
          <p id={`${id}-summary`} className="sr-only">{summary}</p>
          <div className="life-calendar-body" style={{ '--life-calendar-weeks': weeks.length } as CSSProperties} aria-hidden="true">
            <div className="life-calendar-weekdays">
              {weekdayLabels.map((label, index) => (
                <span key={`${label || 'day'}-${index}`} className="life-calendar-weekday">{label}</span>
              ))}
            </div>
            <div className="life-calendar-scroll">
              <div className="life-calendar-months">
                {monthLabels.map((label, index) => (
                  <span key={`${label || 'blank'}-${index}`} className="life-calendar-month">{label}</span>
                ))}
              </div>
              <div className="life-calendar-weeks">
                {weeks.map((week) => (
                  <div key={week[0]?.day} className="life-calendar-week">
                    {week.map((cell) => {
                      if (!cell.inRange) {
                        return <span key={cell.day} className="life-calendar-cell life-calendar-cell--outside" />;
                      }
                      const classes = ['life-calendar-cell', cell.heat ? heatClass(cell.heat) : 'life-calendar-cell--empty'].join(' ');
                      return (
                        <span
                          key={cell.day}
                          className={classes}
                          title={cell.text ? `${cell.label}: ${cell.text}` : `${cell.label}: ${t('lifeScoresNoData')}`}
                        />
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default LifeCalendarChart;

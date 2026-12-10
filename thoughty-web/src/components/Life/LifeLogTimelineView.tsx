import type { CSSProperties } from 'react';

import type { LifeLogItem } from '../../services/api';
import type { TranslationFunction } from '../../types';
import { pluralPhrase } from '../../utils/pluralPhrase';
import type { Language } from '../../utils/translations';
import { itemDaysText, LIFE_LOG_STATUS_KEYS } from './lifeLogs';
import { logTimeline } from './lifeLogTimeline';

interface LifeLogTimelineViewProps {
  /** The items shown (the filters and the search applied). */
  readonly items: readonly LifeLogItem[];
  readonly language: Language;
  /** Opens an item's form; null while the log cannot be changed (archived). */
  readonly onEdit: ((item: LifeLogItem) => void) | null;
  readonly t: TranslationFunction;
}

/**
 * A log's items on a timeline: a band for each year they covered, the latest first, under the months, each item a bar
 * from its first day to its last on a lane of its own where they overlap, named with its days and opening its form.
 * How many items have no day is said under it. Titles follow the privacy blur.
 */
function LifeLogTimelineView({ items, language, onEdit, t }: LifeLogTimelineViewProps) {
  const years = logTimeline(items);
  const months = Array.from({ length: 12 }, (_, month) => new Intl.DateTimeFormat(language, { month: 'short', timeZone: 'UTC' }).format(new Date(Date.UTC(2026, month, 1))));
  const undated = items.filter((item) => item.occurredOn === null).length;

  return (
    <div className="life-log-timeline">
      {years.map(({ year, bars, lanes }) => (
        <section key={year} className="life-log-timeline-year" aria-label={String(year)}>
          <h4 className="life-group-title">{year}</h4>
          <div className="life-log-timeline-months" aria-hidden="true">
            {months.map((month) => <span key={month}>{month}</span>)}
          </div>
          <ul className="life-log-timeline-track" style={{ '--life-timeline-lanes': lanes } as CSSProperties}>
            {bars.map(({ item, left, width, lane, continuesBefore, continuesAfter }) => {
              const label = `${item.title}, ${itemDaysText(item, language)}, ${t(LIFE_LOG_STATUS_KEYS[item.status])}`;
              const style = { left: `${left}%`, width: `${width}%`, top: `${lane * 1.75}rem` };
              const className = `life-log-timeline-bar life-log-status--${item.status}${continuesBefore ? ' life-log-timeline-bar--before' : ''}${continuesAfter ? ' life-log-timeline-bar--after' : ''}`;
              return (
                <li key={item.id} style={style}>
                  {onEdit ? (
                    <button type="button" className={className} onClick={() => onEdit(item)} aria-label={label} title={label}>
                      <span className="privacy-text">{item.title}</span>
                    </button>
                  ) : (
                    <span className={className} title={label}>
                      <span className="privacy-text">{item.title}</span>
                      <span className="sr-only">, {itemDaysText(item, language)}</span>
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      {undated > 0 && <p className="life-muted">{pluralPhrase(t, 'lifeLogTimelineUndated', undated, language)}</p>}
    </div>
  );
}

export default LifeLogTimelineView;

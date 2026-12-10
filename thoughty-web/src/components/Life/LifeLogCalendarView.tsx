import { useId, useState } from 'react';

import type { LifeLogItem } from '../../services/api';
import type { TranslationFunction } from '../../types';
import { writersToday } from '../../utils/entryDate';
import { pluralPhrase } from '../../utils/pluralPhrase';
import type { Language } from '../../utils/translations';
import { writersWeekStart } from '../../utils/writersCalendar';
import { calendarWeeks, itemsOn, openingMonth, shiftMonth } from './lifeLogCalendar';
import { LIFE_LOG_STATUS_KEYS } from './lifeLogs';

interface LifeLogCalendarViewProps {
  /** The items shown (the status filter applied). */
  readonly items: readonly LifeLogItem[];
  readonly language: Language;
  /** Opens an item's form; null while the log cannot be changed (archived). */
  readonly onEdit: ((item: LifeLogItem) => void) | null;
  readonly t: TranslationFunction;
}

/**
 * A log's items on a calendar, a month at a time: a table of weeks from the writer's week start, each day listing the
 * items it was part of (a trip on each of its days), each opening its form; the month moves earlier or later, and
 * how many items have no day is said under it. Titles follow the privacy blur.
 */
function LifeLogCalendarView({ items, language, onEdit, t }: LifeLogCalendarViewProps) {
  const id = useId();
  const today = writersToday();
  const [month, setMonth] = useState(() => openingMonth(items, today));
  const weeks = calendarWeeks(month, writersWeekStart());
  const monthName = new Intl.DateTimeFormat(language, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${month}-01T00:00:00Z`));
  const weekday = new Intl.DateTimeFormat(language, { weekday: 'short', timeZone: 'UTC' });
  const longDay = new Intl.DateTimeFormat(language, { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
  const undated = items.filter((item) => item.occurredOn === null).length;

  return (
    <div className="life-log-calendar">
      <fieldset className="life-timeline-buttons" aria-label={t('lifeLogCalendarMove')}>
        <button type="button" className="life-button" onClick={() => setMonth((shown) => shiftMonth(shown, -1))}>
          <span className="codicon codicon-arrow-left" aria-hidden="true" /> {t('lifeLogCalendarEarlier')}
        </button>
        <button type="button" className="life-button" onClick={() => setMonth(today.slice(0, 7))} disabled={month === today.slice(0, 7)}>
          {t('lifeLogCalendarThisMonth')}
        </button>
        <button type="button" className="life-button" onClick={() => setMonth((shown) => shiftMonth(shown, 1))}>
          {t('lifeLogCalendarLater')} <span className="codicon codicon-arrow-right" aria-hidden="true" />
        </button>
      </fieldset>
      <div className="life-grid-scroll" tabIndex={0} role="group" aria-labelledby={`${id}-month`}>
        <table className="life-grid life-log-calendar-table">
          <caption id={`${id}-month`} aria-live="polite">{monthName}</caption>
          <thead>
            <tr>
              {(weeks[0] ?? []).map((day) => <th key={day} scope="col">{weekday.format(new Date(`${day}T00:00:00Z`))}</th>)}
            </tr>
          </thead>
          <tbody>
            {weeks.map((week) => (
              <tr key={week[0]}>
                {week.map((day) => {
                  const inMonth = day.startsWith(month);
                  const onDay = inMonth ? itemsOn(items, day) : [];
                  return (
                    <td key={day} className={inMonth ? undefined : 'life-log-calendar-outside'} aria-label={inMonth ? longDay.format(new Date(`${day}T00:00:00Z`)) : undefined}>
                      {inMonth && <span className="life-log-calendar-day" aria-hidden="true">{Number(day.slice(8))}</span>}
                      {onDay.length > 0 && (
                        <ul className="life-log-calendar-items">
                          {onDay.map((item) => (
                            <li key={item.id}>
                              {onEdit ? (
                                <button type="button" className={`life-log-calendar-item life-log-status--${item.status}`} onClick={() => onEdit(item)} title={t(LIFE_LOG_STATUS_KEYS[item.status])}>
                                  <span className="privacy-text">{item.title}</span>
                                </button>
                              ) : (
                                <span className={`life-log-calendar-item life-log-status--${item.status} privacy-text`}>{item.title}</span>
                              )}
                            </li>
                          ))}
                        </ul>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {undated > 0 && <p className="life-muted">{pluralPhrase(t, 'lifeLogCalendarUndated', undated, language)}</p>}
    </div>
  );
}

export default LifeLogCalendarView;

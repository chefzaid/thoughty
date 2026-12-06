import { Link } from 'react-router-dom';

import { entryPermalinkPath } from '../../hooks/useAppQuickCapture';
import { getLifeTimelinePath } from '../../types/navigation';
import { formatLifeDay } from './lifeDates';
import { impactLabelKey, impactMark, yearEvents } from './lifeTimeline';
import type { LifeWidgetContext } from './lifeWidgetContext';
import { latestEvents } from './lifeWidgets';

/**
 * The life events (ADR 0029 › Life timeline, events and state spans): the latest ones, each opening its entry, with its
 * day, area and how it weighed, then how many achievements and misfortunes this year holds so far (left out in quiet
 * mode, which keeps counts away) and the way to the life timeline.
 */
export function EventsWidget({ context }: Readonly<{ context: LifeWidgetContext }>) {
  const { events, language, quiet, t } = context;
  if (!events) return <p className="life-muted">{t('lifeLoading')}</p>;
  const year = Number(context.today.slice(0, 4));
  const { achievements, misfortunes } = yearEvents(events, year);
  return (
    <>
      {events.length === 0 ? <p className="life-muted">{t('lifeWidgetEventsEmpty')}</p> : (
        <ul className="life-widget-items">
          {latestEvents(events).map((event) => {
            const area = context.areas.find((each) => each.id === event.areaId);
            return (
              <li key={event.id}>
                <span>
                  <span className="life-year-events-mark" aria-hidden="true">{impactMark(event.impact)} </span>
                  <Link to={entryPermalinkPath(event.entryId)} className="privacy-text">{event.title?.trim() || t('lifeEventUntitled')}</Link>
                </span>
                <span className="life-muted">{[formatLifeDay(event.date, language), area?.name, t(impactLabelKey(event.impact))].filter(Boolean).join(' · ')}</span>
              </li>
            );
          })}
        </ul>
      )}
      {!quiet && events.length > 0 && (
        <p className="life-muted">{t('lifeWidgetEventsYear', { year, achievements: achievements.length, misfortunes: misfortunes.length })}</p>
      )}
      <Link className="life-link" to={getLifeTimelinePath()}>{t('lifeWidgetOpenTimeline')}</Link>
    </>
  );
}

import { Link } from 'react-router-dom';

import { entryPermalinkPath } from '../../hooks/useAppQuickCapture';
import type { LifeArea, LifeEvent } from '../../services/api';
import type { TranslationFunction } from '../../types';
import type { Language } from '../../utils/translations';
import { formatLifeDay } from './lifeDates';
import { impactLabelKey, impactMark, yearEvents } from './lifeTimeline';

interface LifeYearEventsProps {
  readonly events: readonly LifeEvent[];
  readonly year: number;
  /** One area's, on its page; every area's when null, each named. */
  readonly areaId: number | null;
  readonly areas: readonly LifeArea[];
  /** The level of the two headings, under the heading that holds them. */
  readonly headingLevel?: 'h3' | 'h4';
  readonly language: Language;
  readonly t: TranslationFunction;
}

/**
 * A year's **Achievements** (life events that weighed well) and **Misfortunes** (those that weighed hard), the earliest
 * first, in one area or in all of them, each opening its entry. Life events are entries, so these are written in the
 * journal and marked there.
 */
function LifeYearEvents({ events, year, areaId, areas, headingLevel: Heading = 'h3', language, t }: LifeYearEventsProps) {
  const { achievements, misfortunes } = yearEvents(events, year, areaId);
  const list = (shown: readonly LifeEvent[], empty: string) => (shown.length === 0 ? <p className="life-muted">{empty}</p> : (
    <ul className="life-year-events-list">
      {shown.map((event) => {
        const area = areaId === null ? areas.find((each) => each.id === event.areaId) : null;
        return (
          <li key={event.id}>
            <span className="life-year-events-mark" aria-hidden="true">{impactMark(event.impact)}</span>
            <span>
              <Link to={entryPermalinkPath(event.entryId)} className="privacy-text">{event.title?.trim() || t('lifeEventUntitled')}</Link>
              <span className="life-muted">
                {' · '}
                {[formatLifeDay(event.date, language), area?.name, t(impactLabelKey(event.impact))].filter(Boolean).join(' · ')}
              </span>
            </span>
          </li>
        );
      })}
    </ul>
  ));
  return (
    <div className="life-year-events">
      <section aria-label={t('lifeAchievementsOf', { year })}>
        <Heading className="life-group-title">{t('lifeAchievementsOf', { year })}</Heading>
        {list(achievements, t('lifeAchievementsNone', { year }))}
      </section>
      <section aria-label={t('lifeMisfortunesOf', { year })}>
        <Heading className="life-group-title">{t('lifeMisfortunesOf', { year })}</Heading>
        {list(misfortunes, t('lifeMisfortunesNone', { year }))}
      </section>
    </div>
  );
}

export default LifeYearEvents;

import { useId, useState } from 'react';
import { Link } from 'react-router-dom';

import type { LifeArea } from '../../services/api';
import { getLifeTimelinePath, type TranslationFunction } from '../../types';
import { writersToday } from '../../utils/entryDate';
import type { Language } from '../../utils/translations';
import { eventYears } from './lifeTimeline';
import LifeYearEvents from './LifeYearEvents';
import { useLifeEvents } from './useLifeEvents';

/**
 * An area's life events (ADR 0029 › Life timeline, events and state spans): each year's achievements and misfortunes in
 * the area, the latest year first, and the way to the timeline. Events are entries marked from the journal.
 */
function LifeAreaEventsSection({ area, language, t }: Readonly<{ area: LifeArea; language: Language; t: TranslationFunction }>) {
  const id = useId();
  const events = useLifeEvents();
  const own = (events.data?.events ?? []).filter((event) => event.areaId === area.id);
  const years = eventYears(own);
  const [chosen, setChosen] = useState<number | null>(null);
  const year = chosen !== null && years.includes(chosen) ? chosen : years[0] ?? Number(writersToday().slice(0, 4));
  // The area's page says itself when Life tracking cannot be read
  if (!events.isSuccess) return null;
  return (
    <section className="life-section" aria-labelledby={`${id}-title`}>
      <div className="life-section-header">
        <h2 id={`${id}-title`} className="life-section-title">{t('lifeAreaEventsTitle')}</h2>
        <Link className="life-button" to={getLifeTimelinePath()}>
          <span className="codicon codicon-history" aria-hidden="true" /> {t('lifeTimelineOpen')}
        </Link>
      </div>
      {years.length === 0 && <p className="life-muted">{t('lifeAreaEventsEmpty')}</p>}
      {years.length > 0 && (
        <>
          <div className="life-scores-pick">
            <label htmlFor={`${id}-year`}>{t('lifeYear')}</label>
            <select id={`${id}-year`} className="life-input" value={year} onChange={(change) => setChosen(Number(change.target.value))}>
              {years.map((each) => <option key={each} value={each}>{each}</option>)}
            </select>
          </div>
          <LifeYearEvents events={own} year={year} areaId={area.id} areas={[area]} language={language} t={t} />
        </>
      )}
    </section>
  );
}

export default LifeAreaEventsSection;

import { useId, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import PageHeader from '../PageHeader/PageHeader';
import { useQuietMode } from '../QuietMode/quietMode';
import { getPathForView } from '../../types';
import type { LifeEvent } from '../../services/api';
import { writersToday } from '../../utils/entryDate';
import { resolveLanguage } from '../../utils/language';
import type { LifeScoreSpan } from './lifeAreaScores';
import { periodBounds } from './lifeDates';
import LifeEventCard from './LifeEventCard';
import type { LifePageProps } from './LifeOverviewPage';
import { spanPeriodText } from './lifeScoreCharts';
import { eventYears, lifeWindow, shifted, windowText, zoomedIn, zoomedOut, type TimelineWindow } from './lifeTimeline';
import LifeTimelineChart from './LifeTimelineChart';
import LifeTimelineList from './LifeTimelineList';
import LifeYearEvents from './LifeYearEvents';
import { useLifeScoreData } from './useLifeScores';
import { useLifeTimeline } from './useLifeTimeline';
import './Life.css';
import './LifeScores.css';
import './LifeTimeline.css';

/** The scores a zoom draws: each year's across a life or a decade, each month's across a year or in a month. */
const SCORE_SPAN: Record<TimelineWindow['zoom'], LifeScoreSpan> = { life: 'year', decade: 'year', year: 'month', month: 'month' };

/**
 * `/life/timeline` (ADR 0029 › Life timeline, events and state spans): the writer's life on one line, from the whole of
 * it down to a month of days, in all areas or one: eras as bands (state spans among them), the life score or the
 * area's, life events (entries marked as such) and log items. Zoomed and moved with buttons, its marks opening events
 * and its dates zooming in, and shown as a table with **Show as list**; below it, the year's achievements and
 * misfortunes. Today is the writer's day.
 */
function LifeTimelinePage({ theme = 'dark', language: rawLanguage, t }: LifePageProps) {
  const language = resolveLanguage(rawLanguage);
  const navigate = useNavigate();
  const id = useId();
  const quiet = useQuietMode();
  const today = writersToday();
  const data = useLifeTimeline();
  const scoreData = useLifeScoreData();
  const life = useMemo(() => lifeWindow(data.first, today), [data.first, today]);
  const [chosen, setChosen] = useState<TimelineWindow | null>(null);
  const [areaId, setAreaId] = useState<number | null>(null);
  const [asList, setAsList] = useState(false);
  const [selected, setSelected] = useState<LifeEvent | null>(null);
  const [eventYear, setEventYear] = useState<number | null>(null);
  const view = chosen ?? life;

  const inArea = <T,>(list: readonly T[], areaOf: (each: T) => number | null | undefined) => (areaId === null ? list : list.filter((each) => areaOf(each) === areaId));
  const eras = inArea(data.eras, (era) => era.areaId);
  const events = inArea(data.events, (event) => event.areaId);
  const items = inArea(data.items, ({ log }) => log.areaId);
  const span = SCORE_SPAN[view.zoom];
  const { boardOf, ready: scoresReady } = scoreData;
  const scores = useMemo(() => {
    if (!scoresReady) return [];
    const board = boardOf(span);
    const own = areaId === null ? board.life : board.areas.find((row) => row.area.id === areaId)?.scores;
    return [...(own ?? new Map<string, number>())]
      .map(([period, score]) => ({ ...periodBounds(span, period), score, label: spanPeriodText(span, period, language, t) }))
      .filter((score) => score.first <= view.end && score.last >= view.start)
      .sort((left, right) => left.first.localeCompare(right.first));
  }, [areaId, boardOf, language, scoresReady, span, t, view.end, view.start]);

  const years = eventYears(events);
  const windowYear = view.zoom === 'year' || view.zoom === 'month' ? Number(view.start.slice(0, 4)) : null;
  const shownYear = windowYear ?? (eventYear !== null && years.includes(eventYear) ? eventYear : years[0] ?? Number(today.slice(0, 4)));
  const move = (next: TimelineWindow) => {
    setChosen(next.zoom === 'life' ? null : next);
    setSelected(null);
  };
  const centre = selected && selected.date >= view.start && selected.date <= view.end ? selected.date : (today >= view.start && today <= view.end ? today : view.start);

  return (
    <div className={`life-page ${theme}`}>
      <PageHeader
        title={t('lifeTimelineTitle')}
        subtitle={t('lifeTimelineIntro')}
        theme={theme}
        back={{ label: t('lifeAllAreas'), onClick: () => void navigate(getPathForView('life')) }}
        actions={(
          <Link className="life-button" to={getPathForView('journal')}>
            <span className="codicon codicon-book" aria-hidden="true" /> {t('lifeTimelineToJournal')}
          </Link>
        )}
      />
      <p className="life-muted">{t('lifeTimelineHowToMark')}</p>
      {!data.ready && !data.failed && <p className="life-muted" role="status">{t('lifeLoading')}</p>}
      {data.failed && <p className="life-error" role="alert">{t('lifeLoadFailed')}</p>}
      {data.ready && (
        <>
          <section className="life-section" aria-labelledby={`${id}-view`}>
            <div className="life-timeline-controls">
              <div className="life-scores-pick">
                <label htmlFor={`${id}-area`}>{t('lifeTimelineArea')}</label>
                <select id={`${id}-area`} className="life-input" value={areaId ?? ''} onChange={(change) => setAreaId(change.target.value ? Number(change.target.value) : null)}>
                  <option value="">{t('lifeTimelineAllAreas')}</option>
                  {data.areas.map((area) => <option key={area.id} value={area.id}>{[area.icon, area.name].filter(Boolean).join(' ')}</option>)}
                </select>
              </div>
              <div className="life-timeline-buttons" role="group" aria-label={t('lifeTimelineMove')}>
                <button type="button" className="life-button" onClick={() => move(zoomedOut(view, life))} disabled={view.zoom === 'life'}>
                  <span className="codicon codicon-zoom-out" aria-hidden="true" /> {t('lifeTimelineZoomOut')}
                </button>
                <button type="button" className="life-button" onClick={() => move(zoomedIn(view, centre))} disabled={view.zoom === 'month'}>
                  <span className="codicon codicon-zoom-in" aria-hidden="true" /> {t('lifeTimelineZoomIn')}
                </button>
                <button type="button" className="life-button" onClick={() => move(shifted(view, -1))} disabled={view.zoom === 'life'}>
                  <span className="codicon codicon-arrow-left" aria-hidden="true" /> {t('lifeTimelineEarlier')}
                </button>
                <button type="button" className="life-button" onClick={() => move(shifted(view, 1))} disabled={view.zoom === 'life'}>
                  {t('lifeTimelineLater')} <span className="codicon codicon-arrow-right" aria-hidden="true" />
                </button>
                <button type="button" className="life-button" aria-pressed={asList} onClick={() => setAsList((shown) => !shown)}>
                  <span className="codicon codicon-list-flat" aria-hidden="true" /> {t('lifeTimelineAsList')}
                </button>
              </div>
            </div>
            <h2 id={`${id}-view`} className="life-section-title" aria-live="polite">
              {t(`lifeTimelineZoom_${view.zoom}`, { period: windowText(view, language) })}
            </h2>
            {asList ? (
              <LifeTimelineList view={view} eras={eras} events={events} items={items} scores={scores} areas={data.areas} today={today} onSelect={setSelected} language={language} t={t} />
            ) : (
              <LifeTimelineChart
                view={view}
                eras={eras}
                events={events}
                items={items}
                scores={scores}
                areas={data.areas}
                today={today}
                selected={selected?.id ?? null}
                onSelect={setSelected}
                onZoom={move}
                quiet={quiet}
                language={language}
                t={t}
              />
            )}
            {selected && (
              <LifeEventCard
                key={selected.id}
                event={data.events.find((event) => event.id === selected.id) ?? selected}
                areas={data.areas}
                theme={theme}
                onClose={() => setSelected(null)}
                language={language}
                t={t}
              />
            )}
          </section>
          <section className="life-section" aria-labelledby={`${id}-year`}>
            <div className="life-section-header">
              <h2 id={`${id}-year`} className="life-section-title">{t('lifeYearEventsTitle')}</h2>
              {windowYear === null && years.length > 0 && (
                <div className="life-scores-pick">
                  <label htmlFor={`${id}-event-year`}>{t('lifeYear')}</label>
                  <select id={`${id}-event-year`} className="life-input" value={shownYear} onChange={(change) => setEventYear(Number(change.target.value))}>
                    {years.map((year) => <option key={year} value={year}>{year}</option>)}
                  </select>
                </div>
              )}
            </div>
            <LifeYearEvents events={events} year={shownYear} areaId={areaId} areas={data.areas} language={language} t={t} />
          </section>
        </>
      )}
    </div>
  );
}

export default LifeTimelinePage;

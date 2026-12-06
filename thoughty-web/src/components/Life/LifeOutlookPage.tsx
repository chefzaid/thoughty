import { useId, useMemo } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';

import PageHeader from '../PageHeader/PageHeader';
import { getLifeOutlookPath, getLifeTimelinePath, getPathForView } from '../../types';
import { writersToday } from '../../utils/entryDate';
import { resolveLanguage } from '../../utils/language';
import { OUTLOOK_FIRST_YEAR, OUTLOOK_LAST_YEAR, outlookRows, outlookYear, yearTense } from './lifeOutlook';
import LifeOutlookForm from './LifeOutlookForm';
import LifeOutlookReview from './LifeOutlookReview';
import type { LifePageProps } from './LifeOverviewPage';
import LifeYearEvents from './LifeYearEvents';
import { useLifeAreas } from './useLife';
import { useLifeEvents } from './useLifeEvents';
import { useLifeOutlooks, useSaveLifeOutlooks } from './useLifeOutlooks';
import { useLifeScoreData } from './useLifeScores';
import './Life.css';
import './LifeScores.css';
import './LifeTimeline.css';

/**
 * `/life/outlook?year=` (ADR 0029 › The year's outlook and intentions): at the start of a year, the score the writer
 * hopes their life as a whole and each area gets, out of 10, and their intentions; along the way and at its end, the
 * year's scores beside those hopes, and the year's achievements and misfortunes. Today is the writer's day.
 */
function LifeOutlookPage({ theme = 'dark', language: rawLanguage, t }: LifePageProps) {
  const language = resolveLanguage(rawLanguage);
  const navigate = useNavigate();
  const id = useId();
  const today = writersToday();
  const [params] = useSearchParams();
  const year = outlookYear(params.get('year'), today);
  const tense = yearTense(year, today);
  const areas = useLifeAreas();
  const outlooks = useLifeOutlooks();
  const events = useLifeEvents();
  const scoreData = useLifeScoreData(tense !== 'future');
  const save = useSaveLifeOutlooks();
  const all = useMemo(() => outlooks.data?.outlooks ?? [], [outlooks.data]);
  const rows = useMemo(() => outlookRows(areas.data?.areas ?? [], all, year), [all, areas.data, year]);
  const { boardOf, ready: scoresReady } = scoreData;
  const board = useMemo(() => (scoresReady ? boardOf('year') : null), [boardOf, scoresReady]);
  const go = (next: number) => void navigate(getLifeOutlookPath(next));
  const thisYear = Number(today.slice(0, 4));
  const failed = areas.isError || outlooks.isError;
  const ready = areas.isSuccess && outlooks.isSuccess;

  return (
    <div className={`life-page ${theme}`}>
      <PageHeader
        title={t('lifeOutlookTitle')}
        subtitle={t('lifeOutlookIntro')}
        theme={theme}
        back={{ label: t('lifeAllAreas'), onClick: () => void navigate(getPathForView('life')) }}
        actions={(
          <Link className="life-button" to={getLifeTimelinePath()}>
            <span className="codicon codicon-history" aria-hidden="true" /> {t('lifeTimelineOpen')}
          </Link>
        )}
      />
      <div className="life-timeline-buttons" role="group" aria-label={t('lifeOutlookMove')}>
        <button type="button" className="life-button" onClick={() => go(year - 1)} disabled={year <= OUTLOOK_FIRST_YEAR}>
          <span className="codicon codicon-arrow-left" aria-hidden="true" /> {t('lifeOutlookEarlier')}
        </button>
        <button type="button" className="life-button" onClick={() => go(thisYear)} disabled={year === thisYear}>
          {t('lifeOutlookThisYear')}
        </button>
        <button type="button" className="life-button" onClick={() => go(year + 1)} disabled={year >= OUTLOOK_LAST_YEAR}>
          {t('lifeOutlookLater')} <span className="codicon codicon-arrow-right" aria-hidden="true" />
        </button>
      </div>
      <h2 className="life-section-title" aria-live="polite">{t('lifeOutlookYear', { year })}</h2>
      {!ready && !failed && <p className="life-muted" role="status">{t('lifeLoading')}</p>}
      {failed && <p className="life-error" role="alert">{t('lifeLoadFailed')}</p>}
      {ready && (
        <>
          <section className="life-section">
            <LifeOutlookForm key={year} year={year} rows={rows} outlooks={all} onSave={(drafts) => save(year, drafts)} t={t} />
          </section>
          {tense !== 'future' && (
            <section className="life-section" aria-labelledby={`${id}-review`}>
              <h3 id={`${id}-review`} className="life-section-title">{t(tense === 'current' ? 'lifeOutlookReviewSoFar' : 'lifeOutlookReviewTitle', { year })}</h3>
              {!scoresReady && <p className="life-muted" role="status">{t('lifeLoading')}</p>}
              <LifeOutlookReview year={year} rows={rows} outlooks={all} board={board} current={tense === 'current'} language={language} t={t} />
            </section>
          )}
          {tense !== 'future' && (
            <section className="life-section" aria-labelledby={`${id}-events`}>
              <h3 id={`${id}-events`} className="life-section-title">{t('lifeOutlookEventsTitle', { year })}</h3>
              {events.isError && <p className="life-error" role="alert">{t('lifeLoadFailed')}</p>}
              {events.isSuccess && (
                <LifeYearEvents events={events.data.events} year={year} areaId={null} areas={areas.data.areas} headingLevel="h4" language={language} t={t} />
              )}
            </section>
          )}
        </>
      )}
    </div>
  );
}

export default LifeOutlookPage;

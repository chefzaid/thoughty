import { useId, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import PageHeader from '../PageHeader/PageHeader';
import { getLifeDashboardPath } from '../../types/navigation';
import { getPathForView } from '../../types';
import { resolveLanguage } from '../../utils/language';
import { LIFE_SCORE_SPANS, periodBefore, type LifeScoreBoard, type LifeScoreSpan } from './lifeAreaScores';
import LifeHeatTable from './LifeHeatTable';
import type { LifePageProps } from './LifeOverviewPage';
import { scoresChart, scoresHeat, spanPeriodText, wheelData } from './lifeScoreCharts';
import LifeTrendChart from './LifeTrendChart';
import LifeWheel from './LifeWheel';
import { useLifeScoreData } from './useLifeScores';
import './Life.css';
import './LifeScores.css';

type ChartKind = 'line' | 'bar' | 'heatmap';
const CHART_KINDS: readonly ChartKind[] = ['line', 'bar', 'heatmap'];

/** The periods a span's chart shows: a year's months (the year chosen), or every quarter and year. */
function shownPeriods(board: LifeScoreBoard, year: string | null): string[] {
  if (board.span !== 'month') return [...board.periods];
  const chosen = year ?? board.periods.at(-1)?.slice(0, 4);
  return board.periods.filter((period) => period.startsWith(`${chosen}-`));
}

/**
 * `/life/scores` (ADR 0029 › Area scores and dashboards): the life score and each area's month by month (a year at a
 * time), quarter by quarter or year by year, as lines, bars or a heatmap, each with its table; and the wheel of life
 * for any period, compared with another. Worked out from every tracked area's values, as each area's page reads them.
 */
function LifeScoresPage({ theme = 'dark', language: rawLanguage, t }: LifePageProps) {
  const language = resolveLanguage(rawLanguage);
  const navigate = useNavigate();
  const id = useId();
  const data = useLifeScoreData();
  const [span, setSpan] = useState<LifeScoreSpan>('month');
  const [chart, setChart] = useState<ChartKind>('line');
  const [year, setYear] = useState<string | null>(null);
  const [wheelSpan, setWheelSpan] = useState<LifeScoreSpan>('year');
  const [wheelPeriod, setWheelPeriod] = useState<string | null>(null);
  const [compared, setCompared] = useState<string | null | undefined>(undefined);

  const board = data.ready ? data.boardOf(span) : null;
  const wheelBoard = data.ready ? data.boardOf(wheelSpan) : null;
  const years = useMemo(() => (board?.span === 'month' ? [...new Set(board.periods.map((period) => period.slice(0, 4)))].reverse() : []), [board]);
  const periods = board ? shownPeriods(board, year) : [];
  const title = t(`lifeScoresBy_${span}`);
  const scored = useMemo(() => [...(wheelBoard?.life.keys() ?? [])].sort().reverse(), [wheelBoard]);
  const period = wheelPeriod && scored.includes(wheelPeriod) ? wheelPeriod : scored[0] ?? null;
  const before = period ? periodBefore(wheelSpan, period) : null;
  let comparedPeriod: string | null = compared === undefined ? before : compared;
  if (comparedPeriod !== null && !scored.includes(comparedPeriod)) comparedPeriod = null;

  const select = (label: string, key: string, value: string, options: readonly { value: string; label: string }[], onChange: (value: string) => void) => (
    <div className="life-scores-pick">
      <label htmlFor={`${id}-${key}`}>{label}</label>
      <select id={`${id}-${key}`} className="life-input" value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
    </div>
  );
  const spanOptions = LIFE_SCORE_SPANS.map((each) => ({ value: each, label: t(`lifeScoresSpans_${each}`) }));

  return (
    <div className={`life-page ${theme}`}>
      <PageHeader
        title={t('lifeAreaScoresTitle')}
        subtitle={t('lifeAreaScoresIntro')}
        theme={theme}
        back={{ label: t('lifeAllAreas'), onClick: () => void navigate(getPathForView('life')) }}
        actions={(
          <Link className="life-button" to={getLifeDashboardPath()}>
            <span className="codicon codicon-dashboard" aria-hidden="true" /> {t('lifeDashboardsOpen')}
          </Link>
        )}
      />
      {!data.ready && !data.failed && <p className="life-muted" role="status">{t('lifeLoading')}</p>}
      {data.failed && <p className="life-error" role="alert">{t('lifeLoadFailed')}</p>}
      {data.ready && !data.scored && <p className="life-muted">{t('lifeAreaScoresEmpty')}</p>}
      {board && data.scored && (
        <>
          <section className="life-section" aria-labelledby={`${id}-scores`}>
            <div className="life-section-header">
              <h2 id={`${id}-scores`} className="life-section-title">{t('lifeScoresLifeAndAreas')}</h2>
            </div>
            <p className="life-muted">{t('lifeAreaScoresHelp')}</p>
            <div className="life-scores-controls">
              {select(t('lifeScoresSpan'), 'span', span, spanOptions, (value) => setSpan(value as LifeScoreSpan))}
              {years.length > 0 && select(t('lifeYear'), 'year', year ?? years[0]!, years.map((each) => ({ value: each, label: each })), setYear)}
              {select(t('lifeWidgetChart'), 'chart', chart, CHART_KINDS.map((each) => ({ value: each, label: t(`lifeWidgetChart_${each}`) })), (value) => setChart(value as ChartKind))}
            </div>
            {periods.length === 0 && <p className="life-muted">{t('lifeScoresNoneYet')}</p>}
            {periods.length > 0 && chart === 'heatmap' && <LifeHeatTable data={scoresHeat(board, periods, title, language, t)} t={t} />}
            {periods.length > 0 && chart !== 'heatmap' && <LifeTrendChart data={scoresChart(board, periods, title, language, t)} kind={chart} t={t} />}
          </section>
          {wheelBoard && (
            <section className="life-section" aria-labelledby={`${id}-wheel`}>
              <h2 id={`${id}-wheel`} className="life-section-title">{t('lifeWheelTitle')}</h2>
              <p className="life-muted">{t('lifeWheelHelp')}</p>
              <div className="life-scores-controls">
                {select(t('lifeScoresSpan'), 'wheel-span', wheelSpan, spanOptions, (value) => {
                  setWheelSpan(value as LifeScoreSpan);
                  setWheelPeriod(null);
                  setCompared(undefined);
                })}
                {period && select(t('lifeWheelPeriod'), 'wheel-period', period, scored.map((each) => ({ value: each, label: spanPeriodText(wheelSpan, each, language, t) })), (value) => {
                  setWheelPeriod(value);
                  setCompared(undefined);
                })}
                {period && select(
                  t('lifeWheelCompare'),
                  'wheel-compare',
                  comparedPeriod ?? '',
                  [{ value: '', label: t('lifeWheelCompareNone') }, ...scored.filter((each) => each !== period).map((each) => ({ value: each, label: spanPeriodText(wheelSpan, each, language, t) }))],
                  (value) => setCompared(value || null),
                )}
              </div>
              {period
                ? <LifeWheel data={wheelData(wheelBoard, period, comparedPeriod, language, t)} labelledBy={`${id}-wheel`} t={t} />
                : <p className="life-muted">{t('lifeScoresNoneYet')}</p>}
            </section>
          )}
        </>
      )}
    </div>
  );
}

export default LifeScoresPage;

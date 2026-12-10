import { useId, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import PageHeader from '../PageHeader/PageHeader';
import { getLifeScoresPath } from '../../types/navigation';
import { getPathForView } from '../../types';
import { writersToday } from '../../utils/entryDate';
import { resolveLanguage } from '../../utils/language';
import { pluralPhrase } from '../../utils/pluralPhrase';
import { LIFE_SCORE_SPANS, type LifeScoreSpan } from './lifeAreaScores';
import LifeCorrelationLinks from './LifeCorrelationLinks';
import LifeCorrelationMatrix from './LifeCorrelationMatrix';
import { correlate, pairedValues, pairKey, shiftedSeries, strengthOf, strongestLinks, type Correlation, type CorrelationSeries } from './lifeCorrelations';
import { lifeInsights } from './lifeInsights';
import LifeInsightsSection from './LifeInsightsSection';
import type { LifePageProps } from './LifeOverviewPage';
import LifeScatterPlot from './LifeScatterPlot';
import { spanPeriodText } from './lifeScoreCharts';
import LifeSeasonsSection from './LifeSeasonsSection';
import { averageNumberFormat } from './lifeValues';
import { useLifeCorrelations } from './useLifeCorrelations';
import './Life.css';
import './LifeScores.css';
import './LifeCorrelations.css';

/** The strongest links listed. */
const LINKS_SHOWN = 8;
/** The insights told at the top. */
const INSIGHTS_SHOWN = 6;
/** Compared in the same period, the next one, or two later. */
const LAGS = [0, 1, 2] as const;
const JOURNAL = 'journal';
/** The journal's series an area's matrix compares its metrics with. */
const MATRIX_JOURNAL: ReadonlySet<string> = new Set(['mood', 'writingDays']);

/**
 * `/life/correlations` (ADR 0029 › Correlations): what moves together across the writer's metrics, moods, writing and
 * tags, month by month, quarter by quarter or year by year, in the same period or one coming before the other: the
 * insights in plain language, the strongest links in words, a matrix of an area's metrics (or the journal's series), the
 * scatter plot of any pair, and the seasons of any series. Worked out in the browser, without AI.
 */
function LifeCorrelationsPage({ theme = 'dark', language: rawLanguage, t }: LifePageProps) {
  const language = resolveLanguage(rawLanguage);
  const navigate = useNavigate();
  const id = useId();
  const scatterHeading = useRef<HTMLHeadingElement>(null);
  const [span, setSpan] = useState<LifeScoreSpan>('month');
  const [lag, setLag] = useState(0);
  const [group, setGroup] = useState<string | null>(null);
  const [chosen, setChosen] = useState<{ x: string; y: string } | null>(null);
  const data = useLifeCorrelations(span, t);
  const { series, shortName, fullName, areaName } = data;
  const links = useMemo(() => strongestLinks(series, LINKS_SHOWN, lag, span), [lag, series, span]);
  const today = writersToday();
  const insights = useMemo(
    () => lifeInsights(series, lag === 0 ? links : strongestLinks(series, LINKS_SHOWN), span, today, INSIGHTS_SHOWN),
    [lag, links, series, span, today],
  );

  const later = lag === 0 ? null : t(`lifeCorrelationsLater_${lag}_${span}`);
  const laterName = (name: string) => (later ? t('lifeCorrelationsLaterName', { name, later }) : name);
  const rFormat = new Intl.NumberFormat(language, { minimumFractionDigits: 2, maximumFractionDigits: 2, signDisplay: 'exceptZero' });
  const formatR = (r: number) => rFormat.format(r);
  const reading = (correlation: Correlation) => t('lifeCorrelationsReading', {
    strength: t(`lifeCorrelationsStrength_${strengthOf(correlation.r)}`),
    r: formatR(correlation.r),
    over: pluralPhrase(t, `lifeCorrelationsOver_${span}`, correlation.count, language),
  });
  const choose = (x: CorrelationSeries, y: CorrelationSeries) => {
    setChosen({ x: x.key, y: y.key });
    // Read on at the plot, from the keyboard as from the mouse
    requestAnimationFrame(() => scatterHeading.current?.focus());
  };

  const groups = [
    ...data.areaIds.filter((areaId) => series.some((each) => each.areaId === areaId)).map((areaId) => ({ value: String(areaId), label: areaName(areaId) })),
    ...(series.some((each) => each.areaId === null) ? [{ value: JOURNAL, label: t('lifeCorrelationsJournal') }] : []),
  ];
  const shownGroup = groups.find((each) => each.value === group) ?? groups[0];
  const matrix = shownGroup?.value === JOURNAL
    ? series.filter((each) => each.areaId === null)
    : series.filter((each) => String(each.areaId) === shownGroup?.value || MATRIX_JOURNAL.has(each.source));
  const x = series.find((each) => each.key === chosen?.x);
  const y = series.find((each) => each.key === chosen?.y);
  const pairs = x && y ? pairedValues(x, shiftedSeries(y, span, -lag)) : [];
  const pairCorrelation = x && y ? correlate(x, shiftedSeries(y, span, -lag)) : null;

  const select = (key: string, label: string, value: string, options: readonly { value: string; label: string }[], onChange: (value: string) => void) => (
    <div className="life-scores-pick">
      <label htmlFor={`${id}-${key}`}>{label}</label>
      <select id={`${id}-${key}`} className="life-input" value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
    </div>
  );

  return (
    <div className={`life-page ${theme}`}>
      <PageHeader
        title={t('lifeCorrelationsTitle')}
        subtitle={t('lifeCorrelationsIntro')}
        theme={theme}
        back={{ label: t('lifeAllAreas'), onClick: () => void navigate(getPathForView('life')) }}
        actions={(
          <Link className="life-button" to={getLifeScoresPath()}>
            <span className="codicon codicon-graph-line" aria-hidden="true" /> {t('lifeAreaScoresOpen')}
          </Link>
        )}
      />
      {!data.ready && !data.failed && <output className="life-muted">{t('lifeLoading')}</output>}
      {data.failed && <p className="life-error" role="alert">{t('lifeLoadFailed')}</p>}
      {data.ready && data.journalFailed && <p className="life-muted">{t('lifeCorrelationsJournalFailed')}</p>}
      {data.ready && !data.failed && series.length < 2 && <p className="life-muted">{t('lifeCorrelationsEmpty')}</p>}
      {data.ready && series.length >= 2 && (
        <>
          <div className="life-scores-controls">
            {select('span', t('lifeScoresSpan'), span, LIFE_SCORE_SPANS.map((each) => ({ value: each, label: t(`lifeScoresSpans_${each}`) })), (value) => setSpan(value as LifeScoreSpan))}
            {select('lag', t('lifeCorrelationsLag'), String(lag), LAGS.map((each) => ({ value: String(each), label: t(`lifeCorrelationsLag_${each}`) })), (value) => setLag(Number(value)))}
          </div>
          <LifeInsightsSection insights={insights} span={span} nameOf={fullName} language={language} t={t} />
          <p className="life-muted">{t(lag === 0 ? 'lifeCorrelationsHint' : 'lifeCorrelationsLagHint')}</p>
          <section className="life-section" aria-labelledby={`${id}-links`}>
            <h2 id={`${id}-links`} className="life-section-title">{t('lifeCorrelationsLinksTitle')}</h2>
            <LifeCorrelationLinks links={links} nameOf={fullName} later={later} reading={reading} onChoose={choose} t={t} />
          </section>
          {shownGroup && (
            <section className="life-section" aria-labelledby={`${id}-matrix`}>
              <h2 id={`${id}-matrix`} className="life-section-title">{t('lifeCorrelationsMatrixTitle')}</h2>
              <p className="life-muted">{t('lifeCorrelationsMatrixHint')}</p>
              <div className="life-scores-controls">
                {select('group', t('lifeCorrelationsMatrixOf'), shownGroup.value, groups, setGroup)}
              </div>
              <LifeCorrelationMatrix
                series={matrix}
                caption={later
                  ? t('lifeCorrelationsMatrixCaptionLater', { group: shownGroup.label, later })
                  : t('lifeCorrelationsMatrixCaption', { group: shownGroup.label })}
                nameOf={shortName}
                lag={lag}
                span={span}
                laterNameOf={(each) => laterName(shortName(each))}
                chosen={x && y ? pairKey(x, y, lag) : null}
                onChoose={choose}
                formatR={formatR}
                reading={reading}
                t={t}
              />
            </section>
          )}
          {x && y && (
            <section className="life-section" aria-labelledby={`${id}-scatter`}>
              <h2 id={`${id}-scatter`} ref={scatterHeading} tabIndex={-1} className="life-section-title">{t('lifeCorrelationsScatterSection')}</h2>
              <LifeScatterPlot
                xName={fullName(x)}
                yName={laterName(fullName(y))}
                pairs={pairs}
                correlation={pairCorrelation}
                reading={pairCorrelation ? reading(pairCorrelation) : null}
                periodHeader={t(`lifeScoresSpan_${span}`)}
                periodText={(period) => spanPeriodText(span, period, language, t)}
                format={averageNumberFormat(language)}
                t={t}
              />
            </section>
          )}
          {span !== 'year' && <LifeSeasonsSection series={series} span={span} nameOf={fullName} language={language} t={t} />}
        </>
      )}
    </div>
  );
}

export default LifeCorrelationsPage;

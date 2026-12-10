import { useId, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import PageHeader from '../PageHeader/PageHeader';
import { getLifeScoresPath } from '../../types/navigation';
import { getPathForView } from '../../types';
import { writersToday } from '../../utils/entryDate';
import { resolveLanguage } from '../../utils/language';
import { pluralPhrase } from '../../utils/pluralPhrase';
import { LIFE_SCORE_SPANS, type LifeScoreSpan } from './lifeAreaScores';
import LifeCorrelationMatrix from './LifeCorrelationMatrix';
import { correlate, journalSeries, metricSeries, pairedValues, pairKey, strengthOf, strongestLinks, type Correlation, type CorrelationSeries } from './lifeCorrelations';
import type { LifePageProps } from './LifeOverviewPage';
import LifeScatterPlot from './LifeScatterPlot';
import { spanPeriodText } from './lifeScoreCharts';
import { lifeNumberFormat } from './lifeValues';
import { useLifeAreas, useLifeInputs } from './useLife';
import { useLifeAreasValues } from './useLifeAreasValues';
import { useJournalStats } from './useLifeDashboards';
import './Life.css';
import './LifeScores.css';
import './LifeCorrelations.css';

/** The strongest links listed at the top. */
const LINKS_SHOWN = 8;
const JOURNAL = 'journal';
/** The journal's series an area's matrix compares its metrics with. */
const MATRIX_JOURNAL: ReadonlySet<string> = new Set(['mood', 'writingDays']);

/**
 * `/life/correlations` (ADR 0029 › Correlations): what moves together across the writer's metrics, moods, writing and
 * tags, month by month, quarter by quarter or year by year: the strongest links in words, a matrix of an area's metrics
 * (or the journal's series) and the scatter plot of any pair. Worked out in the browser, without AI.
 */
function LifeCorrelationsPage({ theme = 'dark', language: rawLanguage, t }: LifePageProps) {
  const language = resolveLanguage(rawLanguage);
  const navigate = useNavigate();
  const id = useId();
  const today = writersToday();
  const scatterHeading = useRef<HTMLHeadingElement>(null);
  const areas = useLifeAreas();
  const inputs = useLifeInputs();
  const stats = useJournalStats(true);
  const [span, setSpan] = useState<LifeScoreSpan>('month');
  const [group, setGroup] = useState<string | null>(null);
  const [chosen, setChosen] = useState<{ x: string; y: string } | null>(null);

  const tracked = useMemo(() => (areas.data?.areas ?? []).filter((area) => !area.archived), [areas.data]);
  const metrics = useMemo(() => inputs.data?.metrics ?? [], [inputs.data]);
  const areaIds = useMemo(() => tracked.filter((area) => metrics.some((metric) => metric.areaId === area.id && !metric.archived)).map((area) => area.id), [metrics, tracked]);
  const read = useLifeAreasValues(areaIds, today);
  const ready = read.ready && !stats.isPending;
  const series = useMemo(() => (ready
    ? [...metricSeries(tracked, metrics, read.values, span), ...(stats.data ? journalSeries(stats.data, span, today) : [])]
    : []), [metrics, read.values, ready, span, stats.data, today, tracked]);
  const links = useMemo(() => strongestLinks(series, LINKS_SHOWN), [series]);

  const areaName = (areaId: number | null) => {
    const area = tracked.find((each) => each.id === areaId);
    return area ? [area.icon, area.name].filter(Boolean).join(' ') : '';
  };
  const shortName = (each: CorrelationSeries) => {
    if (each.source === 'metric') return each.name;
    return each.source === 'tag' ? t('lifeCorrelationsTag', { tag: each.name }) : t(`lifeCorrelations_${each.source}`);
  };
  const fullName = (each: CorrelationSeries) => (each.source === 'metric' ? t('lifeCorrelationsNamed', { name: each.name, area: areaName(each.areaId) }) : shortName(each));
  const rFormat = new Intl.NumberFormat(language, { minimumFractionDigits: 2, maximumFractionDigits: 2, signDisplay: 'exceptZero' });
  const formatR = (r: number) => rFormat.format(r);
  const overText = (count: number) => pluralPhrase(t, `lifeCorrelationsOver_${span}`, count, language);
  const reading = (correlation: Correlation) => t('lifeCorrelationsReading', {
    strength: t(`lifeCorrelationsStrength_${strengthOf(correlation.r)}`),
    r: formatR(correlation.r),
    over: overText(correlation.count),
  });
  const choose = (x: CorrelationSeries, y: CorrelationSeries) => {
    setChosen({ x: x.key, y: y.key });
    // Read on at the plot, from the keyboard as from the mouse
    requestAnimationFrame(() => scatterHeading.current?.focus());
  };

  const groups = [
    ...tracked.filter((area) => series.some((each) => each.areaId === area.id)).map((area) => ({ value: String(area.id), label: areaName(area.id) })),
    ...(series.some((each) => each.areaId === null) ? [{ value: JOURNAL, label: t('lifeCorrelationsJournal') }] : []),
  ];
  const shownGroup = groups.find((each) => each.value === group) ?? groups[0];
  const matrix = shownGroup?.value === JOURNAL
    ? series.filter((each) => each.areaId === null)
    : series.filter((each) => String(each.areaId) === shownGroup?.value || MATRIX_JOURNAL.has(each.source));
  const x = series.find((each) => each.key === chosen?.x);
  const y = series.find((each) => each.key === chosen?.y);
  const pairCorrelation = x && y ? correlate(x, y) : null;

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
      {!ready && !read.failed && <output className="life-muted">{t('lifeLoading')}</output>}
      {read.failed && <p className="life-error" role="alert">{t('lifeLoadFailed')}</p>}
      {ready && stats.isError && <p className="life-muted">{t('lifeCorrelationsJournalFailed')}</p>}
      {ready && !read.failed && series.length < 2 && <p className="life-muted">{t('lifeCorrelationsEmpty')}</p>}
      {ready && series.length >= 2 && (
        <>
          <div className="life-scores-controls">
            <div className="life-scores-pick">
              <label htmlFor={`${id}-span`}>{t('lifeScoresSpan')}</label>
              <select id={`${id}-span`} className="life-input" value={span} onChange={(event) => setSpan(event.target.value as LifeScoreSpan)}>
                {LIFE_SCORE_SPANS.map((each) => <option key={each} value={each}>{t(`lifeScoresSpans_${each}`)}</option>)}
              </select>
            </div>
          </div>
          <p className="life-muted">{t('lifeCorrelationsHint')}</p>
          <section className="life-section" aria-labelledby={`${id}-links`}>
            <h2 id={`${id}-links`} className="life-section-title">{t('lifeCorrelationsLinksTitle')}</h2>
            {links.length === 0 && <p className="life-muted">{t('lifeCorrelationsLinksNone')}</p>}
            {links.length > 0 && (
              <ul className="life-correlation-links">
                {links.map((link) => (
                  <li key={pairKey(link.x, link.y)}>
                    <p>{t(link.r >= 0 ? 'lifeCorrelationsTogether' : 'lifeCorrelationsOpposite', { x: fullName(link.x), y: fullName(link.y) })}</p>
                    <p className="life-muted privacy-text">{reading(link)}</p>
                    <button
                      type="button"
                      className="life-button"
                      aria-label={t('lifeCorrelationsShowPair', { x: fullName(link.x), y: fullName(link.y) })}
                      onClick={() => choose(link.x, link.y)}
                    >
                      <span className="codicon codicon-graph-scatter" aria-hidden="true" /> {t('lifeCorrelationsShow')}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
          {shownGroup && (
            <section className="life-section" aria-labelledby={`${id}-matrix`}>
              <h2 id={`${id}-matrix`} className="life-section-title">{t('lifeCorrelationsMatrixTitle')}</h2>
              <p className="life-muted">{t('lifeCorrelationsMatrixHint')}</p>
              <div className="life-scores-controls">
                <div className="life-scores-pick">
                  <label htmlFor={`${id}-group`}>{t('lifeCorrelationsMatrixOf')}</label>
                  <select id={`${id}-group`} className="life-input" value={shownGroup.value} onChange={(event) => setGroup(event.target.value)}>
                    {groups.map((each) => <option key={each.value} value={each.value}>{each.label}</option>)}
                  </select>
                </div>
              </div>
              <LifeCorrelationMatrix
                series={matrix}
                caption={t('lifeCorrelationsMatrixCaption', { group: shownGroup.label })}
                nameOf={shortName}
                chosen={x && y ? pairKey(x, y) : null}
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
                yName={fullName(y)}
                pairs={pairedValues(x, y)}
                correlation={pairCorrelation}
                reading={pairCorrelation ? reading(pairCorrelation) : null}
                periodHeader={t(`lifeScoresSpan_${span}`)}
                periodText={(period) => spanPeriodText(span, period, language, t)}
                format={lifeNumberFormat(language)}
                t={t}
              />
            </section>
          )}
        </>
      )}
    </div>
  );
}

export default LifeCorrelationsPage;

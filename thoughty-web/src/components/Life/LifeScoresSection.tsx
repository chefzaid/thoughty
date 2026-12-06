import { useId, useMemo, useState } from 'react';

import { useQuietMode } from '../QuietMode/quietMode';
import type { LifeArea, LifeMetric, LifeValue } from '../../services/api';
import type { TranslationFunction } from '../../types';
import { writersToday } from '../../utils/entryDate';
import type { Language } from '../../utils/translations';
import { lifeWords } from './lifeCells';
import { areaCharts } from './lifeCharts';
import { metricCaption } from './lifeMetricSummary';
import LifeMetricScores from './LifeMetricScores';
import { LifeScore, LifeTableScroll } from './LifeScoreTables';
import { hasScores, lifeMetricStats } from './lifeStats';
import { extremeProps, headlineText } from './lifeStatsFormat';
import { withMarkers, type LifeChartContext } from './lifeChartContext';
import LifeTrendChart from './LifeTrendChart';
import './LifeScores.css';

interface LifeScoresSectionProps {
  readonly area: LifeArea;
  /** Every metric of the area, archived ones included (those a metric succeeds lend it their values). */
  readonly metrics: readonly LifeMetric[];
  readonly values: ReadonlyMap<string, LifeValue>;
  /** The area's state spans and life events, drawn on its charts. */
  readonly context?: LifeChartContext;
  readonly language: Language;
  readonly t: TranslationFunction;
}

/**
 * An area's scores and charts (ADR 0029 › Scores and charts), worked out from the values its grids hold, so they follow
 * every value as it is saved: a table of each metric's averages, all time and the last two years, with its lowest and
 * highest; one metric's scores, chart and tables, chosen from a list; and the area's metrics on a shared scale charted
 * together. Texts have no scores.
 */
function LifeScoresSection({ area, metrics, values, context, language, t }: LifeScoresSectionProps) {
  const today = writersToday();
  const quiet = useQuietMode();
  const id = useId();
  const words = useMemo(() => lifeWords(t), [t]);
  const stats = useMemo(
    () => metrics.filter((metric) => !metric.archived && hasScores(metric)).map((metric) => lifeMetricStats(area, metric, metrics, values, today)),
    [area, metrics, values, today],
  );
  const charts = useMemo(() => areaCharts(stats, words, language, t), [stats, words, language, t]);
  const [chosen, setChosen] = useState<number | null>(null);
  const [chartIndex, setChartIndex] = useState(0);
  const selected = stats.find((each) => each.current.metric.id === chosen) ?? stats[0];
  const chart = charts[Math.min(chartIndex, charts.length - 1)];
  const thisYear = Number(today.slice(0, 4));
  const years = [thisYear, thisYear - 1];

  return (
    <section className="life-section" aria-labelledby="life-scores-title">
      <div className="life-section-header">
        <h2 id="life-scores-title" className="life-section-title">{t('lifeScores')}</h2>
      </div>
      {stats.length === 0 ? <p className="life-empty">{t('lifeScoresEmpty')}</p> : (
        <>
          <p className="life-muted">{t('lifeScoresHelp')}</p>
          <LifeTableScroll label={t('lifeScoresAverages')}>
            <table className="life-grid life-scores-table">
              <caption>{t('lifeScoresAverages')}</caption>
              <thead>
                <tr>
                  <th scope="col">{t('lifeMetric')}</th>
                  <th scope="col">{t('lifeScoresAllTime')}</th>
                  {years.map((year) => <th key={year} scope="col">{year}</th>)}
                  <th scope="col">{t('lifeScoresLowest')}</th>
                  <th scope="col">{t('lifeScoresHighest')}</th>
                </tr>
              </thead>
              <tbody>
                {stats.map(({ current: { metric, allTime, years: perYear } }) => (
                  <tr key={metric.id}>
                    <th scope="row">{metricCaption(metric, t)}</th>
                    <td><LifeScore text={headlineText(metric, allTime, words, language, t)} t={t} /></td>
                    {years.map((year) => {
                      const summary = perYear.find((each) => each.year === year);
                      return <td key={year}><LifeScore text={summary ? headlineText(metric, summary, words, language, t) : null} t={t} /></td>;
                    })}
                    <td><LifeScore {...extremeProps(metric, allTime.lowest, words, language, t)} t={t} /></td>
                    <td><LifeScore {...extremeProps(metric, allTime.highest, words, language, t)} t={t} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </LifeTableScroll>
          {selected && (
            <LifeMetricScores
              key={selected.current.metric.id}
              stats={selected}
              context={withMarkers(context ?? { bands: [], marks: [], today }, selected.current.metric, values.values(), t)}
              words={words}
              language={language}
              quiet={quiet}
              t={t}
              picker={(
                <div className="life-scores-pick">
                  <label htmlFor={`${id}-metric`} className="life-group-title">{t('lifeScoresOf')}</label>
                  <select id={`${id}-metric`} className="life-input" value={selected.current.metric.id} onChange={(event) => setChosen(Number(event.target.value))}>
                    {stats.map(({ current: { metric } }) => <option key={metric.id} value={metric.id}>{metricCaption(metric, t)}</option>)}
                  </select>
                </div>
              )}
            />
          )}
          {chart && (
            <div className="life-scores-panel">
              <h3 className="life-group-title">{t('lifeScoresTogether')}</h3>
              {charts.length > 1 && (
                <div className="life-scores-pick">
                  <label htmlFor={`${id}-scale`}>{t('lifeScoresScale')}</label>
                  <select id={`${id}-scale`} className="life-input" value={charts.indexOf(chart)} onChange={(event) => setChartIndex(Number(event.target.value))}>
                    {charts.map((each, index) => <option key={each.title} value={index}>{each.title}</option>)}
                  </select>
                </div>
              )}
              <LifeTrendChart data={chart} context={context} language={language} t={t} />
            </div>
          )}
        </>
      )}
    </section>
  );
}

export default LifeScoresSection;

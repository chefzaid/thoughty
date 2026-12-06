import { useId, useMemo, useState, type ReactNode } from 'react';
import { pluralPhrase } from '../../utils/pluralPhrase';

import type { TranslationFunction } from '../../types';
import type { Language } from '../../utils/translations';
import type { LifeWords } from './lifeCells';
import type { LifeChartContext } from './lifeChartContext';
import { metricChart } from './lifeCharts';
import { formatLifeDay } from './lifeDates';
import { lifeDefinitionSummary, lifeMetricSummary, metricCaption } from './lifeMetricSummary';
import { LifeScore, LifeSharesTable, LifeYearTable } from './LifeScoreTables';
import type { LifeMetricStats, LifeRun, LifeSeries } from './lifeStats';
import { meetsTarget } from './lifeGoals';
import { latestRecord, recordText } from './lifeRecords';
import { canMoveAverage, withMovingAverage } from './lifeScoreCharts';
import { averageText, extremeProps, headlineText, runText } from './lifeStatsFormat';
import LifeTrendChart from './LifeTrendChart';
import { lifeNumberFormat } from './lifeValues';

interface LifeMetricScoresProps {
  readonly stats: LifeMetricStats;
  /** Where the metric shown is chosen. */
  readonly picker: ReactNode;
  readonly words: LifeWords;
  /** The area's state spans and life events, drawn on the chart. */
  readonly context?: LifeChartContext;
  readonly language: Language;
  readonly quiet: boolean;
  readonly t: TranslationFunction;
}

/** The moving averages a chart offers, in periods; 0 for none. */
const MOVING_WINDOWS = [0, 3, 6, 12] as const;

/** A fact of the list: its name and its value. */
function Fact({ name, children }: Readonly<{ name: string; children: ReactNode }>) {
  return <div><dt>{name}</dt><dd>{children}</dd></div>;
}

/**
 * One metric's scores: its average, lowest and highest, best and worst runs, and (out of quiet mode) how many periods
 * hold a value, do not apply or are missing; its trend chart; its scores year by year and the share of periods at each
 * score. A definition it succeeds on another scale or frequency keeps its own scores under it.
 */
function LifeMetricScores({ stats, picker, words, context, language, quiet, t }: LifeMetricScoresProps) {
  const { current, earlier } = stats;
  const { metric, allTime } = current;
  const id = useId();
  const [movingWindow, setMovingWindow] = useState<number>(0);
  const plain = useMemo(() => metricChart(current, words, language, t), [current, words, language, t]);
  const chart = useMemo(() => (plain && movingWindow > 0 ? withMovingAverage(plain, movingWindow, t) : plain), [plain, movingWindow, t]);
  const record = quiet ? null : latestRecord(current);
  const decimal = (value: number) => averageText(metric, value, words, language, t);
  // A spread is a distance, not a value on the scale: a number with the metric's unit, without its words
  const spreadText = (value: number) => averageText({ ...metric, type: metric.type === 'duration' ? 'duration' : 'number', labels: [] }, value, words, language, t);
  const count = lifeNumberFormat(language);
  const run = (found: LifeRun | null) => <LifeScore text={found ? runText(metric.frequency, found, language, t) : null} t={t} />;
  const tables = (series: LifeSeries, name: string) => (
    <>
      <LifeYearTable series={series} caption={t('lifeScoresByYear', { name })} words={words} language={language} quiet={quiet} t={t} />
      {series.quarters.length > 0 && (
        <LifeYearTable series={series} by="quarter" caption={t('lifeScoresByQuarter', { name })} words={words} language={language} quiet={quiet} t={t} />
      )}
      <LifeSharesTable series={series} caption={t('lifeScoresShares', { name })} words={words} language={language} t={t} />
    </>
  );

  return (
    <div className="life-scores-panel">
      {picker}
      <p className="life-muted">{lifeMetricSummary(metric, language, t)}</p>
      {allTime.count === 0 && <p className="life-muted">{t('lifeScoresNoValues')}</p>}
      <dl className="life-scores-facts">
        {allTime.count > 0 && (
          <Fact name={t(allTime.average === null ? 'lifeScoresMostOften' : 'lifeScoresAverage')}>
            <LifeScore text={headlineText(metric, allTime, words, language, t)} t={t} />
          </Fact>
        )}
        {allTime.lowest && <Fact name={t('lifeScoresLowest')}><LifeScore {...extremeProps(metric, allTime.lowest, words, language, t)} t={t} /></Fact>}
        {allTime.highest && <Fact name={t('lifeScoresHighest')}><LifeScore {...extremeProps(metric, allTime.highest, words, language, t)} t={t} /></Fact>}
        {allTime.median !== null && <Fact name={t('lifeScoresMedian')}><LifeScore text={decimal(allTime.median)} t={t} /></Fact>}
        {allTime.deviation !== null && <Fact name={t('lifeScoresDeviation')}><LifeScore text={spreadText(allTime.deviation)} t={t} /></Fact>}
        {record && <Fact name={t('lifeRecordLatest')}><LifeScore text={recordText(metric, record, language, t)} t={t} /></Fact>}
        {metric.target !== null && metric.target !== undefined && (
          <Fact name={t('lifeMetricTarget')}><LifeScore text={targetText(current, quiet, language, t)} t={t} /></Fact>
        )}
        {metric.direction !== 'neutral' && allTime.average !== null && (
          <>
            <Fact name={t('lifeScoresBestRun')}>{run(current.best)}</Fact>
            <Fact name={t('lifeScoresWorstRun')}>{run(current.worst)}</Fact>
          </>
        )}
        {!quiet && (
          <>
            <Fact name={t('lifeScoresValues')}>{count(allTime.count)}</Fact>
            <Fact name={t('lifeScoresNotApplicable')}>{count(allTime.notApplicable)}</Fact>
            <Fact name={t('lifeScoresMissing')}>{count(allTime.missing)}</Fact>
          </>
        )}
      </dl>
      {metric.direction !== 'neutral' && allTime.average !== null && <p className="life-muted">{t(metric.type === 'boolean' ? 'lifeScoresRunsYesNo' : 'lifeScoresRunsHelp')}</p>}
      {plain && canMoveAverage(metric) && (
        <div className="life-scores-pick">
          <label htmlFor={`${id}-moving`}>{t('lifeChartMoving')}</label>
          <select id={`${id}-moving`} className="life-input" value={movingWindow} onChange={(event) => setMovingWindow(Number(event.target.value))}>
            {MOVING_WINDOWS.map((each) => (
              <option key={each} value={each}>{each === 0 ? t('lifeChartMovingNone') : t('lifeChartMovingOver', { count: each })}</option>
            ))}
          </select>
        </div>
      )}
      {chart && <LifeTrendChart data={chart} context={context} language={language} t={t} />}
      {(allTime.count > 0 || allTime.missing > 0) && tables(current, metricCaption(metric, t))}
      {earlier.map((series) => (
        <div key={series.metric.id} className="life-scores-earlier">
          <p className="life-muted">
            {series.metric.endsOn
              ? t('lifeScoresEarlier', { name: series.metric.name, summary: lifeDefinitionSummary(series.metric, language, t), date: formatLifeDay(series.metric.endsOn, language) })
              : t('lifeScoresEarlierUndated', { name: series.metric.name, summary: lifeDefinitionSummary(series.metric, language, t) })}
          </p>
          {tables(series, `${metricCaption(series.metric, t)} (${lifeDefinitionSummary(series.metric, language, t)})`)}
        </div>
      ))}
    </div>
  );
}

/**
 * A metric's target read with its direction (at least 4), and out of quiet mode how many of its periods with a value
 * met it (slice 12).
 */
function targetText({ metric, points }: LifeSeries, quiet: boolean, language: Language, t: TranslationFunction): string {
  const format = lifeNumberFormat(language);
  const target = `${t(metric.direction === 'lower' ? 'lifeGoalComparisonWord_at_most' : 'lifeGoalComparisonWord_at_least')} ${format(metric.target ?? 0)}`;
  const recorded = points.flatMap((point) => (point.value === null ? [] : [point.value]));
  if (quiet || recorded.length === 0) return target;
  const met = recorded.filter((value) => meetsTarget(metric, value)).length;
  return pluralPhrase(t, 'lifeScoresTargetMet', recorded.length, language, { target, met: format(met) });
}

export default LifeMetricScores;

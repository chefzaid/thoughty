import type { ReactNode } from 'react';

import type { LifeMetric } from '../../services/api';
import type { TranslationFunction } from '../../types';
import type { Language } from '../../utils/translations';
import { lifeOptions, TREND_MARKS, type LifeWords } from './lifeCells';
import { hasAverage, type LifeSeries, type LifeSummary } from './lifeStats';
import { averageText, extremeProps, headlineText, lifePeriodText, shareText } from './lifeStatsFormat';
import { lifeNumberFormat } from './lifeValues';

/** The most scores a table of shares has a column for (a rating from 0 to 10, say); longer scales have none. */
const MOST_SHARE_COLUMNS = 11;

interface ScoreProps {
  readonly text: string | null;
  /** When it was reached, under it. */
  readonly when?: string;
  readonly t: TranslationFunction;
}

/** A score under the privacy blur, or a dash read out as no data. */
export function LifeScore({ text, when, t }: ScoreProps) {
  if (text === null) return <><span aria-hidden="true">—</span><span className="sr-only">{t('lifeScoresNoData')}</span></>;
  return (
    <span className="privacy-text">
      {text}
      {when && <span className="life-scores-when">{when}</span>}
    </span>
  );
}

/**
 * A table that scrolls sideways on its own when it is wider than the page, reachable by Tab so the keyboard scrolls it,
 * named by its caption.
 */
export function LifeTableScroll({ label, children }: Readonly<{ label: string; children: ReactNode }>) {
  return <div className="life-grid-scroll" tabIndex={0} role="group" aria-label={label}>{children}</div>;
}

interface TableProps {
  readonly series: LifeSeries;
  readonly caption: string;
  readonly words: LifeWords;
  readonly language: Language;
  /** Quiet mode: how many values, not applicable and missing are left out. */
  readonly quiet: boolean;
  readonly t: TranslationFunction;
}

/**
 * A series' scores year by year, or quarter by quarter (`by`): the average (or the option chosen most), the median, the
 * lowest and highest, and what was recorded. The quarters leave out the all-time row the years end with.
 */
export function LifeYearTable({ series, caption, words, language, quiet, t, by = 'year' }: TableProps & { readonly by?: 'year' | 'quarter' }) {
  const { metric } = series;
  const count = lifeNumberFormat(language);
  const numbers = hasAverage(metric);
  const cell = (summary: LifeSummary) => (
    <>
      <td><LifeScore text={headlineText(metric, summary, words, language, t)} t={t} /></td>
      {numbers && <td><LifeScore text={summary.median === null ? null : averageText(metric, summary.median, words, language, t)} t={t} /></td>}
      {numbers && <td><LifeScore {...extremeProps(metric, summary.lowest, words, language, t)} t={t} /></td>}
      {numbers && <td><LifeScore {...extremeProps(metric, summary.highest, words, language, t)} t={t} /></td>}
      {!quiet && <td>{count(summary.count)}</td>}
      {!quiet && <td>{count(summary.notApplicable)}</td>}
      {!quiet && <td>{count(summary.missing)}</td>}
    </>
  );
  return (
    <LifeTableScroll label={caption}>
      <table className="life-grid life-scores-table">
        <caption>{caption}</caption>
        <thead>
          <tr>
            <th scope="col">{t(by === 'year' ? 'lifeYear' : 'lifeScoresQuarter')}</th>
            <th scope="col">{t(numbers ? 'lifeScoresAverage' : 'lifeScoresMostOften')}</th>
            {numbers && <th scope="col">{t('lifeScoresMedian')}</th>}
            {numbers && <th scope="col">{t('lifeScoresLowest')}</th>}
            {numbers && <th scope="col">{t('lifeScoresHighest')}</th>}
            {!quiet && <th scope="col">{t('lifeScoresValues')}</th>}
            {!quiet && <th scope="col">{t('lifeScoresNotApplicable')}</th>}
            {!quiet && <th scope="col">{t('lifeScoresMissing')}</th>}
          </tr>
        </thead>
        <tbody>
          {by === 'year' && series.years.map((year) => <tr key={year.year}><th scope="row">{year.year}</th>{cell(year)}</tr>)}
          {by === 'quarter' && series.quarters.map((quarter) => (
            <tr key={quarter.quarter}><th scope="row">{lifePeriodText('quarter', quarter.quarter, language, t)}</th>{cell(quarter)}</tr>
          ))}
          {by === 'year' && <tr><th scope="row">{t('lifeScoresAllTime')}</th>{cell(series.allTime)}</tr>}
        </tbody>
      </table>
    </LifeTableScroll>
  );
}

/** The scores a table of shares has a column for, in the scale's order, with their words; none for a long scale. */
function shareColumns(metric: LifeMetric, words: LifeWords, language: Language): { value: number; label: string }[] {
  const format = lifeNumberFormat(language);
  if (metric.type === 'trend') return TREND_MARKS.map((mark, index) => ({ value: index - 2, label: `${mark} ${words.trend[index] ?? ''}`.trim() }));
  if (metric.type !== 'rating') return lifeOptions(metric, words);
  const [low, high] = [metric.minValue ?? 1, metric.maxValue ?? 5];
  if (high - low + 1 > MOST_SHARE_COLUMNS) return [];
  return Array.from({ length: high - low + 1 }, (_, index) => {
    const label = metric.labels.find((each) => each.value === low + index)?.label;
    return { value: low + index, label: label ? `${format(low + index)} ${label}` : format(low + index) };
  });
}

/** The share of periods at each score or option, all time and per year (40% of the months rated 4). */
export function LifeSharesTable({ series, caption, words, language, t }: Omit<TableProps, 'quiet'>) {
  const columns = shareColumns(series.metric, words, language);
  if (columns.length === 0 || series.allTime.count === 0) return null;
  const rows = [
    { key: 'all', label: t('lifeScoresAllTime'), summary: series.allTime },
    ...series.years.filter((year) => year.count > 0).map((year) => ({ key: String(year.year), label: String(year.year), summary: year as LifeSummary })),
  ];
  return (
    <LifeTableScroll label={caption}>
      <table className="life-grid life-scores-table">
        <caption>{caption}</caption>
        <thead>
          <tr>
            <th scope="col">{t('lifeYear')}</th>
            {columns.map((column) => <th key={column.value} scope="col">{column.label}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ key, label, summary }) => (
            <tr key={key}>
              <th scope="row">{label}</th>
              {columns.map((column) => (
                <td key={column.value}><LifeScore text={shareText((summary.shares.get(column.value) ?? 0) / summary.count, language)} t={t} /></td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </LifeTableScroll>
  );
}

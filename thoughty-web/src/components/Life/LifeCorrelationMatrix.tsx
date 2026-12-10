import type { CSSProperties } from 'react';

import type { TranslationFunction } from '../../types';
import type { LifeScoreSpan } from './lifeAreaScores';
import { correlate, pairKey, shiftedSeries, type Correlation, type CorrelationSeries } from './lifeCorrelations';
import { LifeTableScroll } from './LifeScoreTables';

interface LifeCorrelationMatrixProps {
  readonly series: readonly CorrelationSeries[];
  readonly caption: string;
  readonly nameOf: (series: CorrelationSeries) => string;
  /** Each row compared with each column this many periods of `span` later; 0 for the same period. */
  readonly lag: number;
  readonly span: LifeScoreSpan;
  /** A column's name as compared: itself, or "Mood, the next month" with a lag. */
  readonly laterNameOf: (series: CorrelationSeries) => string;
  /** The key of the pair whose scatter plot is shown (`pairKey`). */
  readonly chosen: string | null;
  readonly onChoose: (x: CorrelationSeries, y: CorrelationSeries) => void;
  /** r as the reader's language writes it, with its sign. */
  readonly formatR: (r: number) => string;
  /** A correlation in words: how strong, r and over how many periods. */
  readonly reading: (correlation: Correlation) => string;
  readonly t: TranslationFunction;
}

/**
 * Every series against every other, as a table: each cell holds r with its sign, coloured by its direction and as
 * strong as it is (the sign and the words tell it without colour), and opens the pair's scatter plot. A pair read over
 * too few periods shows a dash. With a lag the rows come first and the columns after, so a series against itself tells
 * how much it carries over. The values follow the privacy blur.
 */
function LifeCorrelationMatrix({ series, caption, nameOf, lag, span, laterNameOf, chosen, onChoose, formatR, reading, t }: LifeCorrelationMatrixProps) {
  const later = new Map(series.map((each) => [each.key, shiftedSeries(each, span, -lag)] as const));
  const found = new Map<string, Correlation | null>();
  const correlationOf = (x: CorrelationSeries, y: CorrelationSeries) => {
    const key = pairKey(x, y, lag);
    if (!found.has(key)) found.set(key, correlate(x, later.get(y.key)!));
    return found.get(key) ?? null;
  };

  const cell = (row: CorrelationSeries, column: CorrelationSeries) => {
    if (lag === 0 && row.key === column.key) return <td key={column.key} className="life-correlation-self"><span aria-hidden="true">—</span></td>;
    const correlation = correlationOf(row, column);
    if (!correlation) {
      return (
        <td key={column.key}>
          <span aria-hidden="true">—</span>
          <span className="sr-only">{t('lifeCorrelationsTooFew')}</span>
        </td>
      );
    }
    const direction = correlation.r >= 0 ? 'together' : 'opposite';
    const label = t('lifeCorrelationsCell', { x: nameOf(row), y: laterNameOf(column), reading: reading(correlation) });
    return (
      <td key={column.key} className={`life-correlation life-correlation--${direction}`} style={{ '--life-correlation': Math.abs(correlation.r) } as CSSProperties}>
        <button
          type="button"
          className="life-correlation-button privacy-text"
          aria-label={label}
          aria-pressed={chosen === pairKey(row, column, lag)}
          onClick={() => onChoose(row, column)}
        >
          {formatR(correlation.r)}
        </button>
      </td>
    );
  };

  return (
    <LifeTableScroll label={caption}>
      <table className="life-grid life-correlation-matrix">
        <caption>{caption}</caption>
        <thead>
          <tr>
            <td />
            {series.map((column) => <th key={column.key} scope="col">{nameOf(column)}</th>)}
          </tr>
        </thead>
        <tbody>
          {series.map((row) => (
            <tr key={row.key}>
              <th scope="row">{nameOf(row)}</th>
              {series.map((column) => cell(row, column))}
            </tr>
          ))}
        </tbody>
      </table>
    </LifeTableScroll>
  );
}

export default LifeCorrelationMatrix;

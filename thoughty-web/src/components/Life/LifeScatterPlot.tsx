import { useId, useState } from 'react';

import type { TranslationFunction } from '../../types';
import { bestFit, type Correlation } from './lifeCorrelations';
import { LifeScore, LifeTableScroll } from './LifeScoreTables';

interface LifeScatterPlotProps {
  readonly xName: string;
  readonly yName: string;
  /** The periods both series have, in order. */
  readonly pairs: readonly { period: string; x: number; y: number }[];
  readonly correlation: Correlation | null;
  /** The correlation in words: its strength, r and how many periods, for the description. */
  readonly reading: string | null;
  readonly periodHeader: string;
  readonly periodText: (period: string) => string;
  readonly format: (value: number) => string;
  readonly t: TranslationFunction;
}

const WIDTH = 640;
const HEIGHT = 320;

/** A range drawn with a little room on each side, and some width when every value is the same. */
function rangeOf(values: readonly number[]): { low: number; high: number } {
  const low = Math.min(...values);
  const high = Math.max(...values);
  const room = high > low ? (high - low) * 0.05 : 1;
  return { low: low - room, high: high + room };
}

/**
 * Two series against each other, a dot per period (the second series up, the first across) and the straight line
 * closest to them, drawn as an image named by its title and described by the correlation and both ranges, with a switch
 * to the same pairs as a table. The drawing and the table's values follow the privacy blur.
 */
function LifeScatterPlot({ xName, yName, pairs, correlation, reading, periodHeader, periodText, format, t }: LifeScatterPlotProps) {
  const id = useId();
  const [showTable, setShowTable] = useState(false);
  const title = t('lifeCorrelationsScatterTitle', { x: xName, y: yName });
  if (pairs.length === 0) {
    return (
      <div className="life-chart">
        <h3 className="life-group-title">{title}</h3>
        <p className="life-muted">{t('lifeCorrelationsScatterNone')}</p>
      </div>
    );
  }
  const xs = pairs.map((pair) => pair.x);
  const ys = pairs.map((pair) => pair.y);
  const xRange = rangeOf(xs);
  const yRange = rangeOf(ys);
  const left = (x: number) => (x - xRange.low) / (xRange.high - xRange.low);
  const up = (y: number) => (y - yRange.low) / (yRange.high - yRange.low);
  const fit = correlation ? bestFit(pairs) : null;
  const fitY = (x: number) => (fit ? HEIGHT * (1 - up(fit.slope * x + fit.intercept)) : 0);
  const summary = [
    reading ?? t('lifeCorrelationsScatterTooFew'),
    t('lifeCorrelationsScatterRanges', {
      x: xName,
      y: yName,
      xLow: format(Math.min(...xs)),
      xHigh: format(Math.max(...xs)),
      yLow: format(Math.min(...ys)),
      yHigh: format(Math.max(...ys)),
    }),
  ].join(' ');

  return (
    <div className="life-chart life-scatter">
      <div className="life-section-header">
        <h3 id={`${id}-title`} className="life-group-title">{title}</h3>
        <button type="button" className="life-button" aria-pressed={showTable} onClick={() => setShowTable((shown) => !shown)}>
          {t('lifeChartTable')}
        </button>
      </div>
      <p className="life-muted">{reading ?? t('lifeCorrelationsScatterTooFew')}</p>
      {showTable ? (
        <LifeTableScroll label={title}>
          <table className="life-grid life-chart-table life-scores-table" aria-labelledby={`${id}-title`}>
            <thead>
              <tr>
                <th scope="col">{periodHeader}</th>
                <th scope="col">{xName}</th>
                <th scope="col">{yName}</th>
              </tr>
            </thead>
            <tbody>
              {pairs.map((pair) => (
                <tr key={pair.period}>
                  <th scope="row">{periodText(pair.period)}</th>
                  <td><LifeScore text={format(pair.x)} t={t} /></td>
                  <td><LifeScore text={format(pair.y)} t={t} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </LifeTableScroll>
      ) : (
        <>
          <div className="life-scatter-body">
            <span className="life-scatter-axis life-scatter-axis--y" aria-hidden="true">{yName}</span>
            <ol className="life-scatter-levels privacy-text" aria-hidden="true">
              <li>{format(Math.max(...ys))}</li>
              <li>{format(Math.min(...ys))}</li>
            </ol>
            <div className="life-scatter-plot privacy-text" role="img" aria-labelledby={`${id}-title`} aria-describedby={`${id}-summary`}>
              {fit && (
                <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none" aria-hidden="true">
                  <line
                    x1={0}
                    x2={WIDTH}
                    y1={fitY(xRange.low)}
                    y2={fitY(xRange.high)}
                    className="life-scatter-fit"
                    vectorEffect="non-scaling-stroke"
                  />
                </svg>
              )}
              {pairs.map((pair) => (
                <span
                  key={pair.period}
                  className="life-scatter-dot"
                  style={{ left: `${left(pair.x) * 100}%`, top: `${(1 - up(pair.y)) * 100}%` }}
                  title={`${periodText(pair.period)}: ${xName} ${format(pair.x)}, ${yName} ${format(pair.y)}`}
                />
              ))}
            </div>
            <ol className="life-scatter-levels life-scatter-levels--x privacy-text" aria-hidden="true">
              <li>{format(Math.min(...xs))}</li>
              <li>{format(Math.max(...xs))}</li>
            </ol>
            <span className="life-scatter-axis life-scatter-axis--x" aria-hidden="true">{xName}</span>
          </div>
          <p id={`${id}-summary`} className="sr-only">{summary}</p>
        </>
      )}
    </div>
  );
}

export default LifeScatterPlot;

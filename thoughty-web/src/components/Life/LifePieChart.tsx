import { useId, useState } from 'react';

import type { TranslationFunction } from '../../types';
import type { LifePieData } from './lifeScoreCharts';
import { LifeTableScroll } from './LifeScoreTables';

interface LifePieChartProps {
  readonly data: LifePieData;
  /** The id of a heading outside that names it (a dashboard widget's): it then has no heading of its own. */
  readonly labelledBy?: string;
  readonly t: TranslationFunction;
}

const SIZE = 240;
const CENTER = 120;
const OUTER_RADIUS = 96;
const INNER_RADIUS = 46;
const SERIES_STYLES = 8;

const styleOf = (index: number) => index % SERIES_STYLES;

function polar(radius: number, angle: number): { x: number; y: number } {
  return { x: CENTER + radius * Math.cos(angle), y: CENTER + radius * Math.sin(angle) };
}

/** SVG donut slice path from `startAngle` to `endAngle` (radians, clockwise from 12 o'clock). */
function donutSlicePath(startAngle: number, endAngle: number): string {
  const largeArc = endAngle - startAngle > Math.PI ? 1 : 0;
  const outerStart = polar(OUTER_RADIUS, startAngle);
  const outerEnd = polar(OUTER_RADIUS, endAngle);
  const innerEnd = polar(INNER_RADIUS, endAngle);
  const innerStart = polar(INNER_RADIUS, startAngle);
  return [
    `M ${outerStart.x.toFixed(2)} ${outerStart.y.toFixed(2)}`,
    `A ${OUTER_RADIUS} ${OUTER_RADIUS} 0 ${largeArc} 1 ${outerEnd.x.toFixed(2)} ${outerEnd.y.toFixed(2)}`,
    `L ${innerEnd.x.toFixed(2)} ${innerEnd.y.toFixed(2)}`,
    `A ${INNER_RADIUS} ${INNER_RADIUS} 0 ${largeArc} 0 ${innerStart.x.toFixed(2)} ${innerStart.y.toFixed(2)}`,
    'Z',
  ].join(' ');
}

/**
 * A donut/pie chart for dashboard widgets (area scores of a period, or a metric's distribution/yearly shares), drawn
 * as an accessible SVG image with a percentage legend and a **Table** toggle showing exact values and shares.
 */
function LifePieChart({ data, labelledBy, t }: LifePieChartProps) {
  const id = useId();
  const [showTable, setShowTable] = useState(false);
  const { title, subtitle, itemHeader, valueHeader, slices, total, formatValue, formatShare } = data;
  const titleId = labelledBy ?? `${id}-title`;

  let cursor = -Math.PI / 2;
  const arcs = slices.map((slice, index) => {
    const share = total > 0 ? slice.value / total : 0;
    const sweep = share * 2 * Math.PI;
    const startAngle = cursor;
    const endAngle = cursor + sweep;
    cursor = endAngle;
    return { slice, index, share, startAngle, endAngle };
  });

  const summary = arcs
    .map(({ slice, share }) => `${slice.name}: ${formatValue(slice.value)} (${formatShare(share)})`)
    .join(', ');

  return (
    <div className="life-chart">
      <div className="life-section-header">
        {labelledBy ? <span className="life-muted">{subtitle ?? ''}</span> : <h3 id={titleId} className="life-group-title">{title}</h3>}
        <button type="button" className="life-button" aria-pressed={showTable} onClick={() => setShowTable((shown) => !shown)}>
          {t('lifeChartTable')}
        </button>
      </div>
      {showTable ? (
        <LifeTableScroll label={title}>
          <table className="life-grid life-scores-table" aria-labelledby={titleId}>
            <thead>
              <tr>
                <th scope="col">{itemHeader}</th>
                <th scope="col">{valueHeader}</th>
                <th scope="col">{t('lifePieShare')}</th>
              </tr>
            </thead>
            <tbody>
              {arcs.map(({ slice, share }) => (
                <tr key={slice.key}>
                  <th scope="row">{slice.name}</th>
                  <td className="privacy-text">{formatValue(slice.value)}</td>
                  <td className="privacy-text">{formatShare(share)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </LifeTableScroll>
      ) : (
        <div className="life-pie">
          <div className="life-pie-graphic privacy-text" role="img" aria-labelledby={titleId} aria-describedby={`${id}-summary`}>
            <svg viewBox={`0 0 ${SIZE} ${SIZE}`} aria-hidden="true">
              {arcs.length === 1 ? (
                <circle
                  cx={CENTER}
                  cy={CENTER}
                  r={(OUTER_RADIUS + INNER_RADIUS) / 2}
                  fill="none"
                  strokeWidth={OUTER_RADIUS - INNER_RADIUS}
                  className="life-pie-ring life-series-0"
                />
              ) : arcs.map(({ slice, index, startAngle, endAngle }) => (
                <path
                  key={slice.key}
                  d={donutSlicePath(startAngle, endAngle)}
                  className={`life-pie-slice life-series-${styleOf(index)}`}
                />
              ))}
            </svg>
          </div>
          <p id={`${id}-summary`} className="sr-only">{summary}</p>
          <ul className="life-pie-legend privacy-text">
            {arcs.map(({ slice, index, share }) => (
              <li key={slice.key}>
                <span className={`life-pie-swatch life-series-${styleOf(index)}`} aria-hidden="true" />
                <span className="life-pie-name">{slice.name}</span>
                <span className="life-muted">{formatValue(slice.value)} · {formatShare(share)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export default LifePieChart;

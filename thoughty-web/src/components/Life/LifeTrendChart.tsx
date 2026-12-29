import { useId, useRef, useState } from 'react';

import type { TranslationFunction } from '../../types';
import type { Language } from '../../utils/translations';
import LifeChartShareDialog from './LifeChartShareDialog';
import { placeContext, type LifeChartContext } from './lifeChartContext';
import type { LifeChartData, LifeChartSeries } from './lifeCharts';
import { LifeScore, LifeTableScroll } from './LifeScoreTables';
import './LifeTimeline.css';

interface LifeTrendChartProps {
  readonly data: LifeChartData;
  /** Lines (the default), bars side by side, or stacked bars per period. */
  readonly kind?: 'line' | 'bar' | 'stacked';
  /** The id of a heading outside that names it (a dashboard widget's): it then has no heading of its own. */
  readonly labelledBy?: string;
  /** The area's state spans and life events, drawn behind the lines when the chart knows its periods' days. */
  readonly context?: LifeChartContext;
  readonly language?: Language;
  readonly t: TranslationFunction;
}

const WIDTH = 640;
const HEIGHT = 200;
const TOP = 10;
const BOTTOM = HEIGHT - 10;
/** Beyond this many periods, only points standing alone get a marker. */
const MARKED_PERIODS = 36;
/** Each line's dashes and marker, besides its colour, so lines stay apart without colour. */
const DASHES = ['', '7 4', '2 4', '10 4 2 4'];
const SERIES_STYLES = 8;

const styleOf = (index: number) => index % SERIES_STYLES;

/** Runs of consecutive values, each a polyline; a period without one leaves a gap. */
function lineRuns(points: readonly ({ x: number; y: number } | null)[]): string[] {
  const runs: { x: number; y: number }[][] = [[]];
  for (const point of points) {
    if (point) runs.at(-1)!.push(point);
    else if (runs.at(-1)!.length > 0) runs.push([]);
  }
  return runs.filter((run) => run.length > 1).map((run) => run.map(({ x, y }) => `${x},${y}`).join(' '));
}

/** Where bars stand: on zero when the scale holds it, on the scale's bottom otherwise. */
const baselineOf = (low: number, high: number) => (low <= 0 && high >= 0 ? 0 : low);

/**
 * A line or bar chart of scores over time, drawn as an image named by its title and described by each line's range and
 * latest value, with a switch to the same values as a table for readers who cannot see the lines or prefer numbers. Each
 * line has its own colour, dashes and marker; each series of bars its colour and dashed outline. The drawing and the
 * table's values follow the privacy blur. An area's state spans show as bands and its life events as marks, said in the
 * description and under the table. **Share as image** draws it as a picture to download, copy or share.
 */
function LifeTrendChart({ data, kind = 'line', labelledBy, context, language = 'en', t }: LifeTrendChartProps) {
  const { title, periodHeader, periods, ticks, series, scale, levels, format, formatLevel } = data;
  const id = useId();
  const [showTable, setShowTable] = useState(false);
  const [sharing, setSharing] = useState(false);
  const shareRef = useRef<HTMLButtonElement>(null);
  const titleId = labelledBy ?? `${id}-title`;
  const step = WIDTH / Math.max(1, periods.length);
  const xOf = (index: number) => step * index + step / 2;
  const yOf = (value: number) => BOTTOM - ((value - scale.low) / (scale.high - scale.low)) * (BOTTOM - TOP);
  const percent = (value: number, total: number) => `${(value / total) * 100}%`;
  const barWidth = (step * 0.8) / Math.max(1, series.length);
  const stackedWidth = step * 0.65;
  const stackedOffsets = kind === 'stacked'
    ? periods.map((_, at) => {
      let running = 0;
      return series.map((line) => {
        const value = line.values[at];
        if (value === null || value === undefined || !(value > 0)) return null;
        const from = running;
        running += value;
        return { from, to: running };
      });
    })
    : [];
  const baseline = yOf(baselineOf(scale.low, scale.high));
  const placed = context && data.bounds ? placeContext(data.bounds, context, language, t) : null;

  const describe = (line: LifeChartSeries): string | null => {
    const present = line.values.flatMap((value, index) => (value === null ? [] : [{ value, index }]));
    if (present.length === 0) return null;
    const values = present.map(({ value }) => value);
    return t('lifeChartSeriesRead', {
      name: line.name,
      from: periods[present[0]!.index] ?? '',
      to: periods[present.at(-1)!.index] ?? '',
      low: format(Math.min(...values)),
      high: format(Math.max(...values)),
      latest: format(present.at(-1)!.value),
    });
  };

  return (
    <div className="life-chart">
      <div className="life-section-header">
        {labelledBy ? <span /> : <h3 id={titleId} className="life-group-title">{title}</h3>}
        <div className="life-chart-actions">
          <button ref={shareRef} type="button" className="life-button" aria-label={t('lifeChartShareNamed', { title })} onClick={() => setSharing(true)}>
            <span className="codicon codicon-export" aria-hidden="true" /> {t('shareAsImage')}
          </button>
          <button type="button" className="life-button" aria-pressed={showTable} onClick={() => setShowTable((shown) => !shown)}>
            {t('lifeChartTable')}
          </button>
        </div>
      </div>
      {sharing && (
        <LifeChartShareDialog
          data={data}
          kind={kind}
          isDark={!shareRef.current?.closest('.life-page')?.classList.contains('light')}
          onClose={() => setSharing(false)}
          t={t}
        />
      )}
      {showTable ? (
        <LifeTableScroll label={title}>
          <table className="life-grid life-chart-table life-scores-table" aria-labelledby={titleId}>
            <thead>
              <tr>
                <th scope="col">{periodHeader}</th>
                {series.map((line) => <th key={line.key} scope="col">{line.name}</th>)}
              </tr>
            </thead>
            <tbody>
              {periods.map((period, index) => (
                <tr key={period}>
                  <th scope="row">{period}</th>
                  {series.map((line) => {
                    const value = line.values[index];
                    return (
                      <td key={line.key}>
                        <LifeScore text={value === null || value === undefined ? null : format(value)} t={t} />
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </LifeTableScroll>
      ) : null}
      {showTable && placed?.text && <p className="life-muted privacy-text">{placed.text}</p>}
      {showTable ? null : (
        <>
          <div className="life-chart-body">
            <ol className="life-chart-levels privacy-text" aria-hidden="true">
              {levels.map((level) => <li key={level} style={{ top: percent(yOf(level), HEIGHT) }}>{formatLevel(level)}</li>)}
            </ol>
            <div
              className="life-chart-plot privacy-text"
              role="img"
              aria-labelledby={titleId}
              aria-describedby={`${id}-summary`}
            >
              {placed?.bands.map((band) => (
                <span key={band.key} className="life-chart-band" style={{ left: percent(band.left, 1), width: percent(band.width, 1) }} title={band.text} aria-hidden="true">
                  {band.label}
                </span>
              ))}
              {placed?.marks.map((mark) => (
                <span key={mark.key} className={`life-chart-event life-chart-event--${mark.tone}`} style={{ left: percent(mark.left, 1) }} title={mark.text} aria-hidden="true">
                  <span>{mark.mark}</span>
                </span>
              ))}
              <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none" aria-hidden="true">
                {levels.map((level) => (
                  <line key={level} x1={0} x2={WIDTH} y1={yOf(level)} y2={yOf(level)} className="life-chart-gridline" vectorEffect="non-scaling-stroke" />
                ))}
                {kind === 'bar' && series.map((line, index) => line.values.map((value, at) => {
                  if (value === null) return null;
                  const top = Math.min(yOf(value), baseline);
                  return (
                    <rect
                      key={`${line.key}-${periods[at]}`}
                      x={xOf(at) - (step * 0.4) + (barWidth * index)}
                      y={top}
                      width={barWidth}
                      height={Math.max(1, Math.abs(yOf(value) - baseline))}
                      className={`life-chart-bar life-series-${styleOf(index)}`}
                      strokeDasharray={DASHES[index % DASHES.length] || undefined}
                      vectorEffect="non-scaling-stroke"
                    />
                  );
                }))}
                {kind === 'stacked' && series.map((line, index) => periods.map((period, at) => {
                  const segment = stackedOffsets[at]?.[index];
                  if (!segment) return null;
                  return (
                    <rect
                      key={`${line.key}-${period}`}
                      x={xOf(at) - stackedWidth / 2}
                      y={yOf(segment.to)}
                      width={stackedWidth}
                      height={Math.max(1, yOf(segment.from) - yOf(segment.to))}
                      className={`life-chart-bar life-series-${styleOf(index)}`}
                      strokeDasharray={DASHES[index % DASHES.length] || undefined}
                      vectorEffect="non-scaling-stroke"
                    />
                  );
                }))}
                {kind === 'line' && series.map((line, index) => lineRuns(line.values.map((value, at) => (value === null ? null : { x: xOf(at), y: yOf(value) }))).map((run) => (
                  <polyline
                    key={`${line.key}-${run}`}
                    points={run}
                    className={`life-chart-line life-series-${styleOf(index)}`}
                    strokeDasharray={DASHES[index % DASHES.length] || undefined}
                    vectorEffect="non-scaling-stroke"
                  />
                )))}
              </svg>
              {kind === 'line' && series.map((line, index) => line.values.map((value, at) => {
                const alone = (line.values[at - 1] ?? null) === null && (line.values[at + 1] ?? null) === null;
                if (value === null || (periods.length > MARKED_PERIODS && !alone)) return null;
                return (
                  <span
                    key={`${line.key}-${periods[at]}`}
                    className={`life-chart-marker life-series-${styleOf(index)}`}
                    style={{ left: percent(xOf(at), WIDTH), top: percent(yOf(value), HEIGHT) }}
                    title={`${line.name}, ${periods[at]}: ${format(value)}`}
                  />
                );
              }))}
            </div>
            <ol className="life-chart-periods" aria-hidden="true">
              {ticks.map((tick) => <li key={tick.index} style={{ left: percent(xOf(tick.index), WIDTH) }}>{tick.label}</li>)}
            </ol>
          </div>
          <p id={`${id}-summary`} className="sr-only">{[...series.map(describe), placed?.text].filter(Boolean).join(' ')}</p>
          <ul className="life-chart-legend" aria-hidden="true">
            {series.map((line, index) => (
              <li key={line.key}>
                <svg className="life-chart-key" viewBox="0 0 28 10" aria-hidden="true">
                  {kind === 'bar' || kind === 'stacked'
                    ? <rect x={4} y={0} width={20} height={10} className={`life-chart-bar life-series-${styleOf(index)}`} strokeDasharray={DASHES[index % DASHES.length] || undefined} />
                    : <line x1={0} x2={28} y1={5} y2={5} className={`life-chart-line life-series-${styleOf(index)}`} strokeDasharray={DASHES[index % DASHES.length] || undefined} />}
                </svg>
                {kind === 'line' && <span className={`life-chart-marker life-chart-marker--key life-series-${styleOf(index)}`} />}
                {line.name}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

export default LifeTrendChart;

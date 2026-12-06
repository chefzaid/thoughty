import { useId, useState } from 'react';

import type { TranslationFunction } from '../../types';
import { LIFE_SCORE_MAX } from './lifeAreaScores';
import type { LifeWheelData } from './lifeScoreCharts';
import { LifeScore, LifeTableScroll } from './LifeScoreTables';

interface LifeWheelProps {
  readonly data: LifeWheelData;
  /** The id of a heading outside that names it (a dashboard widget's): it then has no heading of its own. */
  readonly labelledBy?: string;
  readonly t: TranslationFunction;
}

const SIZE = 400;
const CENTER = 200;
/** The drawing's top and height: the labels above and below the rim need less room than those on its sides. */
const VIEW_TOP = 50;
const VIEW_HEIGHT = 300;
const RADIUS = 120;
const LABEL_RADIUS = 138;
const RINGS = [2.5, 5, 7.5, 10];
/** A wheel needs three spokes to be a wheel; with fewer areas the scores show as a table. */
const FEWEST_AXES = 3;
const DASHES = ['', '7 4'];

/**
 * The wheel of life (ADR 0029 › Area scores and dashboards): a spoke per area, its score from the centre (0) to the rim
 * (10), and a ring joining the scores of each period, the compared period dashed in another colour. Drawn as an image
 * named by its title and read out ring by ring, with a switch to the same scores as a table, beside the change between
 * the two periods. Scores follow the privacy blur.
 */
function LifeWheel({ data, labelledBy, t }: LifeWheelProps) {
  const id = useId();
  const [showTable, setShowTable] = useState(false);
  const { title, axes, rings, format, short } = data;
  const titleId = labelledBy ?? `${id}-title`;
  const drawable = axes.length >= FEWEST_AXES;
  const angleOf = (index: number) => (index * 2 * Math.PI) / axes.length - Math.PI / 2;
  const pointOf = (index: number, score: number) => {
    const radius = (Math.min(LIFE_SCORE_MAX, Math.max(0, score)) / LIFE_SCORE_MAX) * RADIUS;
    return { x: CENTER + radius * Math.cos(angleOf(index)), y: CENTER + radius * Math.sin(angleOf(index)) };
  };
  const polygon = (scores: readonly (number | null)[]) => scores.map((score, index) => {
    const { x, y } = pointOf(index, score ?? 0);
    return `${x},${y}`;
  }).join(' ');
  const describe = (ring: LifeWheelData['rings'][number]) => `${ring.name}: ${axes.map((axis, index) => {
    const score = ring.values[index];
    return `${axis.name} ${score === null || score === undefined ? t('lifeScoresNoData') : format(score)}`;
  }).join(', ')}.`;
  const [first, second] = rings;

  return (
    <div className="life-chart">
      <div className="life-section-header">
        {labelledBy ? <span /> : <h3 id={titleId} className="life-group-title">{title}</h3>}
        {drawable && (
          <button type="button" className="life-button" aria-pressed={showTable} onClick={() => setShowTable((shown) => !shown)}>
            {t('lifeChartTable')}
          </button>
        )}
      </div>
      {!drawable && <p className="life-muted">{t('lifeWheelFewAreas')}</p>}
      {drawable && !showTable ? (
        <>
          <div className="life-wheel privacy-text" role="img" aria-labelledby={titleId} aria-describedby={`${id}-summary`}>
            <svg viewBox={`0 ${VIEW_TOP} ${SIZE} ${VIEW_HEIGHT}`} aria-hidden="true">
              {RINGS.map((ring) => <polygon key={ring} points={polygon(axes.map(() => ring))} className="life-wheel-grid" />)}
              {axes.map((axis, index) => {
                const rim = pointOf(index, LIFE_SCORE_MAX);
                const label = { x: CENTER + LABEL_RADIUS * Math.cos(angleOf(index)), y: CENTER + LABEL_RADIUS * Math.sin(angleOf(index)) };
                let anchor: 'start' | 'middle' | 'end' = 'middle';
                if (label.x > CENTER + 5) anchor = 'start';
                else if (label.x < CENTER - 5) anchor = 'end';
                return (
                  <g key={axis.key}>
                    <line x1={CENTER} y1={CENTER} x2={rim.x} y2={rim.y} className="life-wheel-grid" />
                    <text x={label.x} y={label.y} textAnchor={anchor} dominantBaseline="middle" className="life-wheel-label">{axis.name}</text>
                  </g>
                );
              })}
              {[...rings].reverse().map((ring) => {
                const index = rings.indexOf(ring);
                return (
                  <g key={ring.key} className={`life-series-${index}`}>
                    <polygon points={polygon(ring.values)} className="life-wheel-ring" strokeDasharray={DASHES[index] || undefined} />
                    {ring.values.map((score, at) => {
                      if (score === null) return null;
                      const { x, y } = pointOf(at, score);
                      return <circle key={axes[at]!.key} cx={x} cy={y} r={index === 0 ? 4.5 : 3.5} className="life-wheel-point" />;
                    })}
                  </g>
                );
              })}
            </svg>
          </div>
          <p id={`${id}-summary`} className="sr-only">{rings.map(describe).join(' ')}</p>
          <ul className="life-chart-legend" aria-hidden="true">
            {rings.map((ring, index) => (
              <li key={ring.key}>
                <svg className="life-chart-key" viewBox="0 0 28 10" aria-hidden="true">
                  <line x1={0} x2={28} y1={5} y2={5} className={`life-chart-line life-series-${index}`} strokeDasharray={DASHES[index] || undefined} />
                </svg>
                {ring.name}
              </li>
            ))}
          </ul>
        </>
      ) : (
        <LifeTableScroll label={title}>
          <table className="life-grid life-scores-table" aria-labelledby={titleId}>
            <thead>
              <tr>
                <th scope="col">{t('lifeScoresArea')}</th>
                {rings.map((ring) => <th key={ring.key} scope="col">{ring.name}</th>)}
                {second && <th scope="col">{t('lifeWheelChange')}</th>}
              </tr>
            </thead>
            <tbody>
              {axes.map((axis, index) => {
                const now = first?.values[index] ?? null;
                const before = second?.values[index] ?? null;
                return (
                  <tr key={axis.key}>
                    <th scope="row">{axis.name}</th>
                    {rings.map((ring) => {
                      const score = ring.values[index] ?? null;
                      return <td key={ring.key}><LifeScore text={score === null ? null : format(score)} t={t} /></td>;
                    })}
                    {second && <td><LifeScore text={now === null || before === null ? null : signed(now - before, short)} t={t} /></td>}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </LifeTableScroll>
      )}
    </div>
  );
}

/** A change with its sign: +1.5, −0.5, 0.0. */
function signed(change: number, format: (score: number) => string): string {
  const rounded = Math.round(change * 10) / 10;
  if (rounded > 0) return `+${format(rounded)}`;
  if (rounded < 0) return `−${format(-rounded)}`;
  return format(0);
}

export default LifeWheel;

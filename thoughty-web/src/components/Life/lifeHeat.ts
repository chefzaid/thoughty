import type { LifeMetric } from '../../services/api';

/**
 * The heatmap colours of the grids (ADR 0029 › Scores and charts). A value is placed on its metric's scale, from its
 * lowest to its highest; when the metric says which way is better, the colour says how good it is, the same colour for
 * good on every metric (`good`, 0 worst to 4 best); otherwise it only says how high it is (`scale`, 0 lowest to 4
 * highest). A bar under the value, as long as the level, says the same without colour.
 */
export interface LifeHeat {
  readonly tone: 'good' | 'scale';
  /** From 0 to 4. */
  readonly level: number;
}

/** The lowest and highest values of a metric's scale. */
export interface LifeHeatScale {
  readonly low: number;
  readonly high: number;
}

const LEVELS = 4;

/**
 * The scale a metric's colours spread over: a rating's, how often's, a trend's or yes or no's own, a number's or a
 * duration's range when it has both ends, or else the lowest to the highest value recorded. Null for a choice or a text, which are
 * not on a scale, and for a scale of one value.
 */
export function heatScaleOf(metric: LifeMetric, recorded: readonly number[]): LifeHeatScale | null {
  let scale: LifeHeatScale | null;
  switch (metric.type) {
    case 'rating':
    case 'mood':
      scale = { low: metric.minValue ?? 1, high: metric.maxValue ?? 5 };
      break;
    case 'frequency':
      scale = { low: 0, high: 4 };
      break;
    case 'trend':
      scale = { low: -2, high: 2 };
      break;
    case 'boolean':
      scale = { low: 0, high: 1 };
      break;
    case 'number':
    case 'duration':
    case 'counter':
    case 'formula':
    case 'log':
      if (metric.minValue !== null && metric.maxValue !== null) scale = { low: metric.minValue, high: metric.maxValue };
      else scale = recorded.length === 0 ? null : { low: Math.min(...recorded), high: Math.max(...recorded) };
      break;
    default:
      scale = null;
  }
  return scale && scale.high > scale.low ? scale : null;
}

/** Where a value falls on its metric's scale, as a colour level; null when the metric has no scale. */
export function heatOf(metric: Pick<LifeMetric, 'direction'>, scale: LifeHeatScale | null, value: number | null): LifeHeat | null {
  if (!scale || value === null) return null;
  const position = Math.min(1, Math.max(0, (value - scale.low) / (scale.high - scale.low)));
  if (metric.direction === 'neutral') return { tone: 'scale', level: Math.round(position * LEVELS) };
  return { tone: 'good', level: Math.round((metric.direction === 'higher' ? position : 1 - position) * LEVELS) };
}

/** The class a cell takes for its colour. */
export const heatClass = (heat: LifeHeat): string => `life-heat life-heat--${heat.tone}-${heat.level}`;

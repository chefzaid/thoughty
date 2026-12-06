import type { TranslationFunction } from '../../types';

interface LifeScoreWeightFieldProps {
  readonly id: string;
  /** What the weight counts in: an area's in the life score, a metric's in its area's score. */
  readonly of: 'area' | 'metric';
  readonly value: number;
  readonly onChange: (weight: number) => void;
  readonly t: TranslationFunction;
}

/** The weights offered: 0 leaves it out, 1 counts as much as the others, up to 10 times as much. */
const WEIGHTS = Array.from({ length: 11 }, (_, weight) => weight);

/**
 * How much an area counts in the life score, or a metric in its area's score (ADR 0029 › Area scores and dashboards):
 * left out, as much as the others, or up to ten times as much.
 */
function LifeScoreWeightField({ id, of, value, onChange, t }: LifeScoreWeightFieldProps) {
  return (
    <div className="life-field">
      <label htmlFor={`${id}-weight`}>{t(of === 'area' ? 'lifeScoreWeightArea' : 'lifeScoreWeightMetric')}</label>
      <select id={`${id}-weight`} className="life-input" value={value} aria-describedby={`${id}-weight-help`} onChange={(event) => onChange(Number(event.target.value))}>
        {WEIGHTS.map((weight) => (
          <option key={weight} value={weight}>{weight === 0 ? t('lifeScoreWeightNone') : t(weight === 1 ? 'lifeScoreWeightUsual' : 'lifeScoreWeightTimes', { weight })}</option>
        ))}
      </select>
      <span id={`${id}-weight-help`} className="life-muted">{t(of === 'area' ? 'lifeScoreWeightAreaHelp' : 'lifeScoreWeightMetricHelp')}</span>
    </div>
  );
}

export default LifeScoreWeightField;

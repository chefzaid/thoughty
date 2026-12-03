import type { LifeMetric } from '../../services/api';

interface LifeLegendProps {
  readonly id: string;
  readonly metric: LifeMetric;
  readonly items: readonly string[];
  /** Names the metric, when several share the grid. */
  readonly named?: boolean;
  /** When it is tracked, and the metric whose values it shows before it starts. */
  readonly notes?: readonly string[];
}

/**
 * A metric's words, help text, dates and the metric it continues, under its grid; the cells point to it, so a screen
 * reader reads it with each one.
 */
function LifeLegend({ id, metric, items, named = false, notes = [] }: LifeLegendProps) {
  if (items.length === 0 && !metric.helpText && notes.length === 0) return null;
  return (
    <p id={id} className="life-muted life-legend">
      {named && <span className="life-legend-name">{metric.name}</span>}
      {items.length > 0 && <span>{items.join(' · ')}</span>}
      {metric.helpText && <span className="privacy-text">{metric.helpText}</span>}
      {notes.map((note) => <span key={note}>{note}</span>)}
    </p>
  );
}

export default LifeLegend;

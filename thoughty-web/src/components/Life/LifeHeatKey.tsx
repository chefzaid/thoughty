import type { TranslationFunction } from '../../types';
import { heatClass, type LifeHeat } from './lifeHeat';

interface LifeHeatKeyProps {
  /** Some metrics say which way is better: their colours go from worse to better. */
  readonly good: boolean;
  /** Some do not: their shades only go from lower to higher. */
  readonly scale: boolean;
  readonly t: TranslationFunction;
}

const LEVELS = [0, 1, 2, 3, 4];

function Shades({ tone, from, to }: Readonly<{ tone: LifeHeat['tone']; from: string; to: string }>) {
  return (
    <span className="life-heat-key-row" aria-hidden="true">
      <span>{from}</span>
      {LEVELS.map((level) => <span key={level} className={`life-heat-swatch ${heatClass({ tone, level })}`} />)}
      <span>{to}</span>
    </span>
  );
}

/**
 * The key to the grids' colours, once above them: worse to better for the metrics that say which way is better, lower
 * to higher for the others, and the bar under each value that says the same without colour. Read out as a sentence.
 */
function LifeHeatKey({ good, scale, t }: LifeHeatKeyProps) {
  return (
    <div className="life-heat-key life-muted">
      <p className="sr-only">{t('lifeHeatKeyRead')}</p>
      {good && <Shades tone="good" from={t('lifeHeatWorse')} to={t('lifeHeatBetter')} />}
      {scale && <Shades tone="scale" from={t('lifeHeatLower')} to={t('lifeHeatHigher')} />}
      <span aria-hidden="true">{t('lifeHeatBar')}</span>
    </div>
  );
}

export default LifeHeatKey;

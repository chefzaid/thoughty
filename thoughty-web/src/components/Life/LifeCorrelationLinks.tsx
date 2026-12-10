import type { TranslationFunction } from '../../types';
import { pairKey, type Correlation, type CorrelationLink, type CorrelationSeries } from './lifeCorrelations';

interface LifeCorrelationLinksProps {
  readonly links: readonly CorrelationLink[];
  readonly nameOf: (series: CorrelationSeries) => string;
  /** How much later the second series is read, in words ("the next month"); null in the same period. */
  readonly later: string | null;
  readonly reading: (correlation: Correlation) => string;
  readonly onChoose: (x: CorrelationSeries, y: CorrelationSeries) => void;
  readonly t: TranslationFunction;
}

/** The sentence telling a link: rising and falling together, or one lower as the other is higher, perhaps later. */
function sentenceOf(link: CorrelationLink, x: string, y: string, later: string | null, t: TranslationFunction): string {
  if (later) return t(link.r >= 0 ? 'lifeCorrelationsTogetherLater' : 'lifeCorrelationsOppositeLater', { x, y, later });
  return t(link.r >= 0 ? 'lifeCorrelationsTogether' : 'lifeCorrelationsOpposite', { x, y });
}

/** The strongest links, each in a sentence with how strong it is, and a button opening its scatter plot. */
function LifeCorrelationLinks({ links, nameOf, later, reading, onChoose, t }: LifeCorrelationLinksProps) {
  if (links.length === 0) return <p className="life-muted">{t('lifeCorrelationsLinksNone')}</p>;
  return (
    <ul className="life-correlation-links">
      {links.map((link) => {
        const x = nameOf(link.x);
        const y = nameOf(link.y);
        return (
          <li key={pairKey(link.x, link.y, link.lag)}>
            <p>{sentenceOf(link, x, y, later, t)}</p>
            <p className="life-muted privacy-text">{reading(link)}</p>
            <button
              type="button"
              className="life-button"
              aria-label={t('lifeCorrelationsShowPair', { x, y: later ? t('lifeCorrelationsLaterName', { name: y, later }) : y })}
              onClick={() => onChoose(link.x, link.y)}
            >
              <span className="codicon codicon-graph-scatter" aria-hidden="true" /> {t('lifeCorrelationsShow')}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export default LifeCorrelationLinks;

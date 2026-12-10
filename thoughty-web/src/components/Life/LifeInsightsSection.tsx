import { useId } from 'react';

import type { TranslationFunction } from '../../types';
import { pluralPhrase } from '../../utils/pluralPhrase';
import type { Language } from '../../utils/translations';
import type { LifeScoreSpan } from './lifeAreaScores';
import type { CorrelationSeries } from './lifeCorrelations';
import type { LifeInsight } from './lifeInsights';
import { spanPeriodText } from './lifeScoreCharts';
import { averageNumberFormat } from './lifeValues';

interface LifeInsightsSectionProps {
  readonly insights: readonly LifeInsight[];
  readonly span: LifeScoreSpan;
  readonly nameOf: (series: CorrelationSeries) => string;
  readonly language: Language;
  readonly t: TranslationFunction;
}

/** An insight in a sentence, in the reader's language. */
function sentenceOf(insight: LifeInsight, span: LifeScoreSpan, nameOf: (series: CorrelationSeries) => string, language: Language, t: TranslationFunction): string {
  const format = averageNumberFormat(language);
  switch (insight.kind) {
    case 'split':
      return t(`lifeInsightSplit_${span}`, {
        x: nameOf(insight.x),
        threshold: format(insight.threshold),
        y: nameOf(insight.y),
        above: format(insight.above),
        below: format(insight.below),
      });
    case 'unusual':
      return t(insight.high ? 'lifeInsightUnusualHigh' : 'lifeInsightUnusualLow', {
        period: spanPeriodText(span, insight.period, language, t),
        name: nameOf(insight.series),
        value: format(insight.value),
        average: format(insight.average),
      });
    default:
      return pluralPhrase(t, `lifeInsight${insight.rising ? 'Rising' : 'Falling'}_${span}`, insight.count, language, {
        name: nameOf(insight.series),
        from: format(insight.from),
        to: format(insight.to),
      });
  }
}

/**
 * **Insights**: what stands out, in plain language and without AI: a latest value far from the usual and a run getting
 * better or worse (each said to be good news or worth a look, in words as well as colour), then what the strongest
 * links mean in numbers. Shown on the page only; nothing is sent. The numbers follow the privacy blur.
 */
function LifeInsightsSection({ insights, span, nameOf, language, t }: LifeInsightsSectionProps) {
  const id = useId();
  return (
    <section className="life-section" aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`} className="life-section-title">{t('lifeInsightsTitle')}</h2>
      {insights.length === 0 && <p className="life-muted">{t('lifeInsightsNone')}</p>}
      {insights.length > 0 && (
        <ul className="life-insights">
          {insights.map((insight) => {
            const tone = insight.kind === 'split' ? 'neutral' : insight.tone;
            const key = insight.kind === 'split' ? `split:${insight.x.key}|${insight.y.key}` : `${insight.kind}:${insight.series.key}`;
            return (
              <li key={key} className={`life-insight life-insight--${tone}`}>
                {tone !== 'neutral' && <span className="life-insight-tone">{t(`lifeInsightTone_${tone}`)}</span>}
                <span className="privacy-text">{sentenceOf(insight, span, nameOf, language, t)}</span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export default LifeInsightsSection;

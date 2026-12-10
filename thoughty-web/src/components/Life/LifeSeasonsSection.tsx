import { useId, useState } from 'react';

import type { TranslationFunction } from '../../types';
import type { Language } from '../../utils/translations';
import type { CorrelationSeries } from './lifeCorrelations';
import type { LifeChartData } from './lifeCharts';
import { seasonPeaks, seasonsOf, type Season, type SeasonSpan } from './lifeSeasons';
import LifeTrendChart from './LifeTrendChart';
import { averageNumberFormat } from './lifeValues';

interface LifeSeasonsSectionProps {
  readonly series: readonly CorrelationSeries[];
  readonly span: SeasonSpan;
  readonly nameOf: (series: CorrelationSeries) => string;
  readonly language: Language;
  readonly t: TranslationFunction;
}

/** A month of the year (1 to 12) as the reader's language names it, in full or short. */
const monthName = (slot: number, language: Language, month: 'long' | 'short') =>
  new Intl.DateTimeFormat(language, { month, timeZone: 'UTC' }).format(new Date(Date.UTC(2024, slot - 1, 1)));

/** The bars of a series' seasons, on a scale with a little room around its averages. */
function seasonsChart(seasons: readonly Season[], series: CorrelationSeries, name: string, span: SeasonSpan, language: Language, t: TranslationFunction): LifeChartData {
  const label = (slot: number, short = false) => {
    if (span !== 'month') return t('lifeQuarterFull', { quarter: slot });
    return monthName(slot, language, short ? 'short' : 'long');
  };
  const averages = seasons.map((season) => season.average);
  const drawn = averages.filter((average): average is number => average !== null);
  const low = Math.min(0, ...drawn);
  const high = Math.max(...drawn);
  const room = high > low ? (high - low) * 0.1 : 1;
  const scale = { low, high: high + room };
  const format = averageNumberFormat(language);
  return {
    title: t(`lifeCorrelationsSeasonsChart_${span}`, { name }),
    periodHeader: t(`lifeScoresSpan_${span}`),
    periods: seasons.map((season) => label(season.slot)),
    ticks: seasons.map((season, index) => ({ index, label: label(season.slot, true) })),
    series: [{ key: series.key, name, values: averages }],
    scale,
    levels: Array.from({ length: 5 }, (_, index) => scale.low + ((scale.high - scale.low) * index) / 4),
    format,
    formatLevel: format,
  };
}

/**
 * **Seasons**: what changes with the time of year, for any series the page compares: each month's (or quarter's)
 * average across every year it has a value in, as bars with their table, and in words the highest and the lowest.
 */
function LifeSeasonsSection({ series, span, nameOf, language, t }: LifeSeasonsSectionProps) {
  const id = useId();
  const [chosen, setChosen] = useState<string | null>(null);
  const shown = series.find((each) => each.key === chosen) ?? series[0];
  if (!shown) return null;
  const name = nameOf(shown);
  const seasons = seasonsOf(shown, span);
  const peaks = seasonPeaks(seasons);
  const format = averageNumberFormat(language);
  const slotName = (slot: number) => (span === 'month' ? monthName(slot, language, 'long') : t('lifeQuarterFull', { quarter: slot }));

  return (
    <section className="life-section" aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`} className="life-section-title">{t('lifeCorrelationsSeasonsTitle')}</h2>
      <p className="life-muted">{t('lifeCorrelationsSeasonsHint')}</p>
      <div className="life-scores-controls">
        <div className="life-scores-pick">
          <label htmlFor={`${id}-of`}>{t('lifeCorrelationsSeasonsOf')}</label>
          <select id={`${id}-of`} className="life-input" value={shown.key} onChange={(event) => setChosen(event.target.value)}>
            {series.map((each) => <option key={each.key} value={each.key}>{nameOf(each)}</option>)}
          </select>
        </div>
      </div>
      {peaks ? (
        <p className="privacy-text">
          {t('lifeCorrelationsSeasonsPeak', {
            name,
            high: slotName(peaks.high.slot),
            highValue: format(peaks.high.average!),
            low: slotName(peaks.low.slot),
            lowValue: format(peaks.low.average!),
          })}
        </p>
      ) : (
        <p className="life-muted">{t('lifeCorrelationsSeasonsNone')}</p>
      )}
      {peaks && <LifeTrendChart data={seasonsChart(seasons, shown, name, span, language, t)} kind="bar" language={language} t={t} />}
    </section>
  );
}

export default LifeSeasonsSection;

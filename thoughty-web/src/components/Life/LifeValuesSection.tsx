import { Fragment, useId, useMemo, useState } from 'react';

import type { LifeMetric, LifeValue } from '../../services/api';
import type { TranslationFunction } from '../../types';
import { writersToday } from '../../utils/entryDate';
import type { Language } from '../../utils/translations';
import LifeDailyGrid from './LifeDailyGrid';
import LifeLegend from './LifeLegend';
import LifeValueGrid, { type GridCell } from './LifeValueGrid';
import { legendItems, lifeCellHint, lifeCellText, lifeWords, parseLifeCell, takesWords } from './lifeCells';
import { metricCaption } from './lifeMetricSummary';
import { periodYear, yearPeriod } from './lifePeriods';
import { periodGrid } from './lifePeriodGrids';
import { FIRST_LIFE_YEAR, lifeCellKey, lifeNumberFormat, type LifeCellValue } from './lifeValues';
import type { LifeOutcome } from './useLife';
import './LifeGrids.css';

/** The years shown at first: this one and the two before, or back to the first one with a value. */
const YEARS_SHOWN = 3;

interface LifeValuesSectionProps {
  readonly metrics: readonly LifeMetric[];
  readonly values: ReadonlyMap<string, LifeValue>;
  readonly language: Language;
  readonly onSave: (metric: LifeMetric, period: string, value: LifeCellValue | undefined) => LifeOutcome;
  readonly onReport: (outcome: string | null, done: string) => void;
  readonly t: TranslationFunction;
}

/**
 * The area's values to fill in, by how often each metric is tracked: the daily ones a month at a time, a year × week
 * grid for each weekly metric, year × January–December for each monthly one, year × Q1–Q4 for each quarterly one, and
 * one row of years for the yearly ones. A cell left empty (or `-`, `?`) has no data, which is not zero; `n/a` says the
 * period does not apply. Each cell reads and shows its metric's type: a number, a duration, yes or no, an option, a
 * trend or a text.
 */
function LifeValuesSection({ metrics, values, language, onSave, onReport, t }: LifeValuesSectionProps) {
  const today = writersToday();
  const thisYear = Number(today.slice(0, 4));
  const earliest = useMemo(
    () => Math.min(thisYear - YEARS_SHOWN + 1, ...[...values.values()].map((value) => periodYear(value.period))),
    [thisYear, values],
  );
  const [extraYears, setExtraYears] = useState(0);
  const id = useId();
  const firstYear = Math.max(FIRST_LIFE_YEAR, earliest - extraYears);
  const years = Array.from({ length: thisYear - firstYear + 1 }, (_, index) => firstYear + index);
  const format = lifeNumberFormat(language);
  const words = lifeWords(t);
  const active = metrics.filter((metric) => !metric.archived);
  const byFrequency = (frequency: LifeMetric['frequency']) => active.filter((metric) => metric.frequency === frequency);
  const legendId = (metric: LifeMetric) => `${id}-legend-${metric.id}`;
  const items = new Map(active.map((metric) => [metric.id, legendItems(metric, words, format)]));
  const hasLegend = (metric: LifeMetric) => (items.get(metric.id)?.length ?? 0) > 0 || Boolean(metric.helpText);

  const cellOf = (metric: LifeMetric, period: string, label: string): GridCell => {
    const saved = values.get(lifeCellKey(metric.id, period));
    return {
      metric,
      period,
      label: `${metric.name}, ${label}`,
      saved: lifeCellText(metric, saved, words, format),
      hint: lifeCellHint(metric, saved, words),
      words: takesWords(metric),
      describedBy: hasLegend(metric) ? legendId(metric) : undefined,
    };
  };

  const save = async ({ metric, period, label }: GridCell, text: string): Promise<string | null> => {
    const parsed = parseLifeCell(metric, text, words, format);
    if (parsed.kind === 'invalid') return t(parsed.problem.key, parsed.problem.params);
    const existing = values.get(lifeCellKey(metric.id, period));
    if (parsed.kind === 'empty' && !existing) return null;
    let value: LifeCellValue | undefined;
    if (parsed.kind === 'value') value = parsed.value;
    else if (parsed.kind === 'notApplicable') value = { value: null, text: null, notApplicable: true };
    const outcome = await onSave(metric, period, value);
    if (outcome) return t(outcome);
    onReport(null, t(value ? 'lifeValueSaved' : 'lifeValueCleared', { cell: label }));
    return null;
  };

  const legend = (metric: LifeMetric, named = false) => (
    <LifeLegend key={metric.id} id={legendId(metric)} metric={metric} items={items.get(metric.id) ?? []} named={named} />
  );
  const daily = byFrequency('day');
  const yearly = byFrequency('year');
  const periodic = (['week', 'month', 'quarter'] as const).flatMap(byFrequency);

  return (
    <section className="life-section" aria-labelledby="life-values-title">
      <div className="life-section-header">
        <h2 id="life-values-title" className="life-section-title">{t('lifeValues')}</h2>
        {active.length > daily.length && firstYear > FIRST_LIFE_YEAR && (
          <button type="button" className="life-button" onClick={() => setExtraYears((count) => count + 1)}>
            {t('lifeEarlierYear', { year: firstYear - 1 })}
          </button>
        )}
      </div>
      {active.length === 0 ? <p className="life-empty">{t('lifeValuesEmpty')}</p> : <p className="life-muted">{t('lifeValuesHelp')}</p>}
      {daily.length > 0 && (
        <LifeDailyGrid
          metrics={daily}
          today={today}
          language={language}
          cellOf={cellOf}
          onSave={save}
          legends={daily.map((metric) => legend(metric, daily.length > 1))}
          t={t}
        />
      )}
      {periodic.map((metric) => {
        const { columns, rows } = periodGrid(metric, years, language, cellOf, t);
        return (
          <div key={metric.id} className="life-grid-block">
            <LifeValueGrid caption={metricCaption(metric, t)} cornerLabel={t('lifeYear')} columns={columns} rows={rows} onSave={save} />
            {legend(metric)}
          </div>
        );
      })}
      {yearly.length > 0 && (
        <div className="life-grid-block">
          <LifeValueGrid
            caption={t('lifeYearlyMetrics')}
            cornerLabel={t('lifeMetric')}
            columns={years.map((year) => ({ key: String(year), label: String(year) }))}
            rows={yearly.map((metric) => ({
              key: String(metric.id),
              header: metricCaption(metric, t),
              cells: years.map((year) => cellOf(metric, yearPeriod(year), String(year))),
            }))}
            onSave={save}
          />
          {yearly.map((metric) => <Fragment key={metric.id}>{legend(metric, true)}</Fragment>)}
        </div>
      )}
    </section>
  );
}

export default LifeValuesSection;

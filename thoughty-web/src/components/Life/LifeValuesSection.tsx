import { Fragment, useId, useMemo, useState } from 'react';

import type { LifeArea, LifeMetric, LifeValue } from '../../services/api';
import type { TranslationFunction } from '../../types';
import { writersToday } from '../../utils/entryDate';
import type { Language } from '../../utils/translations';
import LifeDailyGrid from './LifeDailyGrid';
import LifeLegend from './LifeLegend';
import LifeHeatKey from './LifeHeatKey';
import LifeValueGrid, { type GridCell } from './LifeValueGrid';
import { legendItems, lifeCellHint, lifeCellText, lifeWords, parseLifeCell, takesWords } from './lifeCells';
import { datesText, formatLifeDay, periodBefore, periodInRange, rangeOf, rangeYears } from './lifeDates';
import { heatOf, heatScaleOf } from './lifeHeat';
import { lifeDefinitionSummary, metricCaption } from './lifeMetricSummary';
import { earlierMetricOf } from './lifeSuccession';
import { periodYear, yearPeriod } from './lifePeriods';
import { periodGrid } from './lifePeriodGrids';
import { FIRST_LIFE_YEAR, lifeCellKey, lifeNumberFormat, type LifeCellValue } from './lifeValues';
import type { LifeOutcome } from './useLife';
import './LifeGrids.css';
import './LifeScores.css';

/** The years shown at first: this one and the two before, or back to the first one with a value. */
const YEARS_SHOWN = 3;

interface LifeValuesSectionProps {
  /** The area, whose dates bound its metrics'. */
  readonly area: LifeArea;
  /** Every metric of the area, archived ones included (the one a metric succeeds lends it its earlier values). */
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
 * trend or a text. Periods outside a metric's dates (and its area's) are greyed, as they are not missing; before a
 * metric starts, the values of the metric it succeeds show greyed in their own words, when it was tracked as often.
 * Values on a scale take its heatmap colours, explained once above the grids.
 */
function LifeValuesSection({ area, metrics, values, language, onSave, onReport, t }: LifeValuesSectionProps) {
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
  const ranges = new Map(active.map((metric) => [metric.id, rangeOf(area, metric)]));
  const earlier = new Map(active.map((metric) => [metric.id, earlierMetricOf(metric, metrics)]));
  const heatScales = useMemo(() => {
    const recorded = (metric: LifeMetric) => [...values.values()].flatMap((value) => (value.metricId === metric.id && value.value !== null ? [value.value] : []));
    return new Map(metrics.map((metric) => [metric.id, heatScaleOf(metric, recorded(metric))]));
  }, [metrics, values]);
  const notesOf = (metric: LifeMetric): string[] => {
    const dates = datesText({ startsOn: ranges.get(metric.id)?.start ?? null, endsOn: ranges.get(metric.id)?.end ?? null }, language, t);
    const before = earlier.get(metric.id);
    const shown = before && metric.startsOn
      ? t('lifeEarlierValues', { name: before.name, summary: lifeDefinitionSummary(before, language, t), date: formatLifeDay(metric.startsOn, language) })
      : null;
    return [dates, shown].filter((note): note is string => note !== null);
  };
  /** The first year the metric a metric succeeds has a value in, to show its values from there. */
  const earliestYear = (before: LifeMetric | null | undefined): number | null => {
    if (!before) return null;
    const own = [...values.values()].filter((value) => value.metricId === before.id).map((value) => periodYear(value.period));
    return own.length > 0 ? Math.max(firstYear, Math.min(...own)) : null;
  };
  const heated = active.filter((metric) => heatScales.get(metric.id));
  const hasLegend = (metric: LifeMetric) => (items.get(metric.id)?.length ?? 0) > 0 || Boolean(metric.helpText) || notesOf(metric).length > 0;

  const cellOf = (metric: LifeMetric, period: string, label: string): GridCell => {
    const saved = values.get(lifeCellKey(metric.id, period));
    const base = {
      metric,
      period,
      label: `${metric.name}, ${label}`,
      saved: lifeCellText(metric, saved, words, format),
      hint: lifeCellHint(metric, saved, words),
      words: takesWords(metric),
      describedBy: hasLegend(metric) ? legendId(metric) : undefined,
    };
    const tracked = periodInRange(metric.frequency, period, ranges.get(metric.id) ?? { start: null, end: null });
    const before = earlier.get(metric.id);
    if (!saved && before && metric.startsOn && periodBefore(metric.frequency, period, metric.startsOn)) {
      const old = values.get(lifeCellKey(before.id, period));
      if (old) {
        const was = { name: before.name, summary: lifeDefinitionSummary(before, language, t) };
        const text = lifeCellText(before, old, words, format);
        const note = t('lifeCellEarlier', was);
        return {
          ...base, readOnly: true, saved: text, note, hint: [lifeCellHint(before, old, words), note].filter(Boolean).join(' · '),
          readOut: t('lifeCellEarlierRead', { cell: base.label, value: text, ...was }),
        };
      }
    }
    if (tracked) return { ...base, heat: saved && !saved.notApplicable ? heatOf(metric, heatScales.get(metric.id) ?? null, saved.value) : null };
    const note = t('lifeCellOutside');
    return saved ? { ...base, outside: true, note } : { ...base, readOnly: true, note, readOut: t('lifeCellOutsideRead', { cell: base.label }) };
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
    <LifeLegend key={metric.id} id={legendId(metric)} metric={metric} items={items.get(metric.id) ?? []} named={named} notes={notesOf(metric)} />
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
      {heated.length > 0 && <LifeHeatKey good={heated.some((metric) => metric.direction !== 'neutral')} scale={heated.some((metric) => metric.direction === 'neutral')} t={t} />}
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
        const range = ranges.get(metric.id) ?? { start: null, end: null };
        const { columns, rows } = periodGrid(metric, rangeYears(years, range, earliestYear(earlier.get(metric.id))), language, cellOf, t);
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

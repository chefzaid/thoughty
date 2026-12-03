import { Fragment, useMemo, useState } from 'react';

import type { LifeMetric, LifeValue } from '../../services/api';
import type { TranslationFunction } from '../../types';
import { writersToday } from '../../utils/entryDate';
import type { Language } from '../../utils/translations';
import LifeValueGrid, { type GridCell, type GridColumn, type GridRow } from './LifeValueGrid';
import {
  checkLifeValue,
  FIRST_LIFE_YEAR,
  lifeCellKey,
  lifeNumberFormat,
  lifeValueText,
  monthPeriod,
  parseLifeValue,
  periodYear,
  ratingLabel,
  yearPeriod,
  type LifeCellValue,
} from './lifeValues';
import type { LifeOutcome } from './useLife';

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
 * The area's values to fill in: a year × January–December grid for each monthly metric, and one row of years for the
 * yearly ones. A cell left empty (or `-`, `?`) has no data, which is not zero; `n/a` says the period does not apply.
 */
function LifeValuesSection({ metrics, values, language, onSave, onReport, t }: LifeValuesSectionProps) {
  const thisYear = Number(writersToday().slice(0, 4));
  const earliest = useMemo(
    () => Math.min(thisYear - YEARS_SHOWN + 1, ...[...values.values()].map((value) => periodYear(value.period))),
    [thisYear, values],
  );
  const [extraYears, setExtraYears] = useState(0);
  const firstYear = Math.max(FIRST_LIFE_YEAR, earliest - extraYears);
  const years = Array.from({ length: thisYear - firstYear + 1 }, (_, index) => firstYear + index);
  const format = lifeNumberFormat(language);
  const notApplicable = t('lifeNotApplicableShort');
  const monthName = (month: number, style: 'short' | 'long') =>
    new Intl.DateTimeFormat(language, { month: style, timeZone: 'UTC' }).format(new Date(Date.UTC(2000, month - 1, 1)));
  const months: GridColumn[] = Array.from({ length: 12 }, (_, index) => ({
    key: String(index + 1),
    label: monthName(index + 1, 'short'),
    fullLabel: monthName(index + 1, 'long'),
  }));
  const active = metrics.filter((metric) => !metric.archived);
  const monthly = active.filter((metric) => metric.frequency === 'month');
  const yearly = active.filter((metric) => metric.frequency === 'year');

  const cellOf = (metric: LifeMetric, period: string, label: string): GridCell => {
    const saved = values.get(lifeCellKey(metric.id, period));
    return { metric, period, label: `${metric.name}, ${label}`, saved: lifeValueText(saved, format, notApplicable), hint: ratingLabel(metric, saved?.value) };
  };

  const save = async ({ metric, period, label }: GridCell, text: string): Promise<string | null> => {
    const parsed = parseLifeValue(text, notApplicable);
    if (parsed.kind === 'invalid') return t('lifeValueNotANumber');
    if (parsed.kind === 'number') {
      const problem = checkLifeValue(metric, parsed.value, format);
      if (problem) return t(problem.key, problem.params);
    }
    const existing = values.get(lifeCellKey(metric.id, period));
    if (parsed.kind === 'empty' && !existing) return null;
    let value: LifeCellValue | undefined;
    if (parsed.kind === 'number') value = { value: parsed.value, notApplicable: false };
    else if (parsed.kind === 'notApplicable') value = { value: null, notApplicable: true };
    const outcome = await onSave(metric, period, value);
    if (outcome) return t(outcome);
    onReport(null, t(value ? 'lifeValueSaved' : 'lifeValueCleared', { cell: label }));
    return null;
  };

  /** A metric's rating labels and help text under its grid, named when several metrics share the grid. */
  const legend = (metric: LifeMetric, named = false) => {
    const labels = [...metric.labels].sort((a, b) => b.value - a.value).map((label) => `${format(label.value)} = ${label.label}`);
    if (labels.length === 0 && !metric.helpText) return null;
    return (
      <p className="life-muted life-legend">
        {named && <span className="life-legend-name">{metric.name}</span>}
        {labels.length > 0 && <span>{labels.join(' · ')}</span>}
        {metric.helpText && <span className="privacy-text">{metric.helpText}</span>}
      </p>
    );
  };

  const captionOf = (metric: LifeMetric) => (metric.unit ? `${metric.name} (${metric.unit})` : metric.name);

  return (
    <section className="life-section" aria-labelledby="life-values-title">
      <div className="life-section-header">
        <h2 id="life-values-title" className="life-section-title">{t('lifeValues')}</h2>
        {active.length > 0 && firstYear > FIRST_LIFE_YEAR && (
          <button type="button" className="life-button" onClick={() => setExtraYears((count) => count + 1)}>
            {t('lifeEarlierYear', { year: firstYear - 1 })}
          </button>
        )}
      </div>
      {active.length === 0 ? <p className="life-empty">{t('lifeValuesEmpty')}</p> : <p className="life-muted">{t('lifeValuesHelp')}</p>}
      {monthly.map((metric) => {
        const rows: GridRow[] = years.map((year) => ({
          key: String(year),
          header: String(year),
          cells: months.map((month, index) => cellOf(metric, monthPeriod(year, index + 1), `${month.fullLabel} ${year}`)),
        }));
        return (
          <div key={metric.id} className="life-grid-block">
            <LifeValueGrid caption={captionOf(metric)} cornerLabel={t('lifeYear')} columns={months} rows={rows} onSave={save} />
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
              header: captionOf(metric),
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

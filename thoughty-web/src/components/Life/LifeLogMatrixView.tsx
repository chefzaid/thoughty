import { useId, useState } from 'react';

import type { LifeLog, LifeLogItem } from '../../services/api';
import type { TranslationFunction } from '../../types';
import { writersToday } from '../../utils/entryDate';
import { lifeMonthOrder } from '../../utils/lifeYearStart';
import { moneyText } from './lifeLogs';
import { logMatrix, type LifeLogMeasure } from './lifeLogMatrix';

interface LifeLogMatrixViewProps {
  readonly log: LifeLog;
  readonly items: readonly LifeLogItem[];
  readonly language: string;
  readonly t: TranslationFunction;
}

/**
 * The year × month matrix of a log: how many items happened each month of each year (or the sum of a number or an
 * amount field), with each year's total, each month's total and its average per year. A captioned table with row and
 * column headers, so a screen reader reads each count with its year and month.
 */
function LifeLogMatrixView({ log, items, language, t }: LifeLogMatrixViewProps) {
  const id = useId();
  const [measureKey, setMeasureKey] = useState('count');
  const summable = log.fields.filter((field) => field.type === 'number' || field.type === 'money' || field.type === 'duration');
  const field = summable.find((candidate) => String(candidate.id) === measureKey) ?? null;
  const measure: LifeLogMeasure = field ? { kind: 'sum', fieldId: field.id } : { kind: 'count' };
  const matrix = logMatrix(items, measure, Number(writersToday().slice(0, 4)));
  const monthOrder = matrix?.monthOrder ?? lifeMonthOrder();
  const months = monthOrder.map((month) => new Intl.DateTimeFormat(language, { month: 'short', timeZone: 'UTC' }).format(new Date(Date.UTC(2000, month - 1, 1))));
  const numbers = new Intl.NumberFormat(language, { maximumFractionDigits: 2 });
  const show = (value: number) => {
    if (value === 0) return <span aria-hidden="true" className="life-muted">·</span>;
    return field?.type === 'money' ? moneyText(value, field.unit, language) : numbers.format(value);
  };
  const cell = (value: number) => (
    <>
      {show(value)}
      {value === 0 && <span className="sr-only">0</span>}
    </>
  );
  const caption = field ? t('lifeLogMatrixSumCaption', { log: log.name, field: field.name }) : t('lifeLogMatrixCountCaption', { log: log.name });

  return (
    <div className="life-grid-block">
      {summable.length > 0 && (
        <label className="life-field life-log-measure" htmlFor={`${id}-measure`}>
          <span>{t('lifeLogMatrixMeasure')}</span>
          <select id={`${id}-measure`} className="life-input" value={measureKey} onChange={(event) => setMeasureKey(event.target.value)}>
            <option value="count">{t('lifeLogMatrixCount')}</option>
            {summable.map((candidate) => <option key={candidate.id} value={String(candidate.id)}>{t('lifeLogMatrixSum', { field: candidate.name })}</option>)}
          </select>
        </label>
      )}
      {!matrix ? <p className="life-empty">{t('lifeLogMatrixEmpty')}</p> : (
        <div className="life-grid-scroll" tabIndex={0} role="group" aria-label={caption}>
          <table className="life-grid life-scores-table life-log-matrix privacy-text">
            <caption>{caption}</caption>
            <thead>
              <tr>
                <th scope="col">{t('lifeLogMatrixYear')}</th>
                {months.map((month) => <th key={month} scope="col">{month}</th>)}
                <th scope="col">{t('lifeLogMatrixTotal')}</th>
              </tr>
            </thead>
            <tbody>
              {matrix.rows.map((row) => (
                <tr key={row.year}>
                  <th scope="row">{row.label}</th>
                  {row.months.map((value, month) => <td key={months[month]}>{cell(value)}</td>)}
                  <td className="life-log-matrix-total">{cell(row.total)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row">{t('lifeLogMatrixTotal')}</th>
                {matrix.monthTotals.map((value, month) => <td key={months[month]}>{cell(value)}</td>)}
                <td className="life-log-matrix-total">{cell(matrix.total)}</td>
              </tr>
              <tr>
                <th scope="row">{t('lifeLogMatrixAverage')}</th>
                {matrix.monthAverages.map((value, month) => <td key={months[month]}>{cell(value)}</td>)}
                <td className="life-log-matrix-total">{cell(matrix.yearAverage)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
      <p className="life-muted">{t('lifeLogMatrixHelp')}</p>
    </div>
  );
}

export default LifeLogMatrixView;

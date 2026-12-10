import { useId, useState } from 'react';

import type { LifeLog, LifeLogField, LifeLogItem } from '../../services/api';
import type { TranslationFunction } from '../../types';
import { lifeWords } from './lifeCells';
import { formatLifeDay } from './lifeDates';
import { fieldReader, logRecords, productReader, recordFields, recordGroupFields, volumeFields } from './lifeLogRecords';
import { fieldValueText } from './lifeLogs';
import type { Language } from '../../utils/translations';

interface LifeLogRecordsViewProps {
  readonly log: LifeLog;
  /** The items shown (the status filter and the search applied). */
  readonly items: readonly LifeLogItem[];
  readonly language: Language;
  readonly t: TranslationFunction;
}

/**
 * A log's records: the best of a number, amount or rating field (the heaviest load, a personal record) and the latest,
 * each with its day, how it moved since the first and the average, for the whole log or for each kind of item (each exercise, by a
 * words or choice field), the kinds with the most items first. Names follow the privacy blur.
 */
function LifeLogRecordsView({ log, items, language, t }: LifeLogRecordsViewProps) {
  const id = useId();
  const numbers = recordFields(log.fields);
  const kinds = recordGroupFields(log.fields);
  const multiplied = volumeFields(log.fields);
  const [chosen, setChosen] = useState(() => String(numbers.at(-1)?.id ?? ''));
  const [byId, setById] = useState(() => kinds[0]?.id ?? null);
  const field = numbers.find((each) => String(each.id) === chosen) ?? numbers[0];
  if (!field) return <p className="life-empty">{t('lifeLogRecordsNoField')}</p>;
  const volume = chosen === 'volume' && multiplied.length > 0;
  const volumeName = t('lifeLogRecordsVolume', { fields: multiplied.map((each) => each.name).join(' × ') });
  const by = kinds.find((each) => each.id === byId) ?? null;
  const records = logRecords(items, volume ? productReader(multiplied) : fieldReader(field), by);
  const words = lifeWords(t);
  // A volume is written as a number, with the unit of the one field that has one (kg for sets × reps × load)
  const units = multiplied.flatMap((each) => (each.unit ? [each.unit] : []));
  const shownField = volume ? { ...field, type: 'number' as const, unit: units.length === 1 ? units[0]! : null } : field;
  const valueText = (value: number) => fieldValueText(shownField, { fieldId: field.id, value, text: null, date: null }, words, language);
  const changeText = (change: number) => (change > 0 ? `+${valueText(change)}` : valueText(change));
  const name = volume ? volumeName : field.name;
  const caption = by ? t('lifeLogRecordsOfEach', { field: name, by: by.name }) : t('lifeLogRecordsOf', { field: name });

  return (
    <div className="life-log-records">
      <div className="life-log-toolbar">
        <label className="life-field" htmlFor={`${id}-field`}>
          <span>{t('lifeLogRecordsBestOf')}</span>
          <select id={`${id}-field`} className="life-input" value={volume ? 'volume' : String(field.id)} onChange={(event) => setChosen(event.target.value)}>
            {numbers.map((each: LifeLogField) => <option key={each.id} value={String(each.id)}>{each.name}</option>)}
            {multiplied.length > 0 && <option value="volume">{volumeName}</option>}
          </select>
        </label>
        {kinds.length > 0 && (
          <label className="life-field" htmlFor={`${id}-by`}>
            <span>{t('lifeLogRecordsForEach')}</span>
            <select id={`${id}-by`} className="life-input" value={by?.id ?? ''} onChange={(event) => setById(event.target.value ? Number(event.target.value) : null)}>
              <option value="">{t('lifeLogRecordsWholeLog')}</option>
              {kinds.map((each) => <option key={each.id} value={each.id}>{each.name}</option>)}
            </select>
          </label>
        )}
      </div>
      {records.length === 0 ? (
        <p className="life-empty">{t('lifeLogRecordsNone', { field: name })}</p>
      ) : (
        <table className="life-grid life-log-table">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr>
              {by && <th scope="col">{by.name}</th>}
              <th scope="col">{t('lifeLogRecordsBest')}</th>
              <th scope="col">{t('lifeLogRecordsLatest')}</th>
              <th scope="col">{t('lifeLogRecordsChange')}</th>
              <th scope="col">{t('lifeLogRecordsAverage')}</th>
              <th scope="col">{t('lifeLogRecordsItems')}</th>
            </tr>
          </thead>
          <tbody>
            {records.map((record) => (
              <tr key={record.key}>
                {by && <th scope="row"><span className="privacy-text">{record.name}</span></th>}
                <td className="life-log-days">
                  <strong className="privacy-text">{valueText(record.best.value)}</strong> · {formatLifeDay(record.best.item.occurredOn!, language)}
                </td>
                <td className="life-log-days">
                  <span className="privacy-text">{valueText(record.latest.value)}</span> · {formatLifeDay(record.latest.item.occurredOn!, language)}
                </td>
                <td className="life-log-days privacy-text">{changeText(record.change)}</td>
                <td className="life-log-days privacy-text">{valueText(record.average)}</td>
                <td className="life-log-days">{record.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

export default LifeLogRecordsView;

import type { LifeLogField } from '../../services/api';
import type { TranslationFunction } from '../../types';
import type { MetricFields } from './lifeMetricDraft';
import type { LifeSourceLog } from './lifeSources';

/** The field types a log metric adds up. */
const SUMMED = ['number', 'money', 'duration'];
/** The field types a log metric can filter by (a choice category, or yes/no). */
const FILTERED = ['choice', 'boolean'];

type FeedKey = 'logId' | 'logFieldId' | 'logFilterFieldId' | 'logFilterValue';

interface LifeLogFeedFieldsProps {
  readonly id: string;
  readonly fields: Pick<MetricFields, FeedKey>;
  /** Every log of the writer's, named as the area's page names them. */
  readonly logs: readonly LifeSourceLog[];
  readonly set: <K extends FeedKey>(key: K, value: MetricFields[K]) => void;
  /** Marks the log to choose when it is the field to fix. */
  readonly invalid: { 'aria-invalid'?: true; 'aria-describedby'?: string };
  readonly register: (element: HTMLSelectElement | null) => void;
  readonly t: TranslationFunction;
}

function filterOptionsOf(field: LifeLogField, t: TranslationFunction): readonly { value: string; label: string }[] {
  if (field.type === 'boolean') {
    return [
      { value: '1', label: t('lifeYes') },
      { value: '0', label: t('lifeNo') },
    ];
  }
  return field.labels.map((option) => ({ value: String(option.value), label: option.label }));
}

/**
 * What feeds a log metric: one of the writer's logs, in this area or another, in each period either how many of its
 * items began then or the sum of one of its number, duration or amount fields over them, optionally filtered by one
 * choice category or yes/no field.
 */
function LifeLogFeedFields({ id, fields, logs, set, invalid, register, t }: LifeLogFeedFieldsProps) {
  const chosen = logs.find((each) => String(each.log.id) === fields.logId)?.log;
  const summed = (chosen?.fields ?? []).filter((field) => SUMMED.includes(field.type));
  const filterable = (chosen?.fields ?? []).filter(
    (field) => FILTERED.includes(field.type) && (field.type === 'boolean' || field.labels.length > 0),
  );
  const filterField = filterable.find((field) => String(field.id) === fields.logFilterFieldId);
  const filterOptions = filterField ? filterOptionsOf(filterField, t) : [];

  if (logs.length === 0) return <p className="life-muted">{t('lifeLogFeedNone')}</p>;
  return (
    <>
      <div className="life-form-grid">
        <label className="life-field" htmlFor={`${id}-log`}>
          <span>{t('lifeLogFeedLog')}</span>
          <select
            ref={register}
            id={`${id}-log`}
            className="life-input"
            value={fields.logId}
            onChange={(event) => {
              set('logId', event.target.value);
              set('logFieldId', '');
              set('logFilterFieldId', '');
              set('logFilterValue', '');
            }}
            {...invalid}
          >
            <option value="">{t('lifeLogFeedChoose')}</option>
            {logs.map(({ log, label }) => <option key={log.id} value={String(log.id)}>{label}</option>)}
          </select>
        </label>
        {chosen && (
          <label className="life-field" htmlFor={`${id}-log-field`}>
            <span>{t('lifeLogFeedMeasure')}</span>
            <select id={`${id}-log-field`} className="life-input" value={fields.logFieldId} onChange={(event) => set('logFieldId', event.target.value)}>
              <option value="">{t('lifeLogFeedCount')}</option>
              {summed.map((field) => <option key={field.id} value={String(field.id)}>{t('lifeLogFeedSum', { field: field.name })}</option>)}
            </select>
          </label>
        )}
        {chosen && filterable.length > 0 && (
          <label className="life-field" htmlFor={`${id}-log-filter-field`}>
            <span>{t('lifeLogFeedFilter')}</span>
            <select
              id={`${id}-log-filter-field`}
              className="life-input"
              value={fields.logFilterFieldId}
              onChange={(event) => {
                const nextId = event.target.value;
                set('logFilterFieldId', nextId);
                const nextField = filterable.find((field) => String(field.id) === nextId);
                const firstOption = nextField ? filterOptionsOf(nextField, t)[0]?.value ?? '' : '';
                set('logFilterValue', firstOption);
              }}
            >
              <option value="">{t('lifeLogFeedFilterAll')}</option>
              {filterable.map((field) => <option key={field.id} value={String(field.id)}>{field.name}</option>)}
            </select>
          </label>
        )}
        {filterField && filterOptions.length > 0 && (
          <label className="life-field" htmlFor={`${id}-log-filter-value`}>
            <span>{t('lifeLogFeedFilterValue')}</span>
            <select
              id={`${id}-log-filter-value`}
              className="life-input"
              value={fields.logFilterValue}
              onChange={(event) => set('logFilterValue', event.target.value)}
            >
              {filterOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          </label>
        )}
      </div>
      <p className="life-muted">{t('lifeLogFeedHelp')}</p>
    </>
  );
}

export default LifeLogFeedFields;

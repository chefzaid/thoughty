import type { TranslationFunction } from '../../types';
import type { MetricFields } from './lifeMetricDraft';
import type { LifeSourceLog } from './lifeSources';

/** The field types a log metric adds up. */
const SUMMED = ['number', 'money'];

interface LifeLogFeedFieldsProps {
  readonly id: string;
  readonly fields: Pick<MetricFields, 'logId' | 'logFieldId'>;
  /** Every log of the writer's, named as the area's page names them. */
  readonly logs: readonly LifeSourceLog[];
  readonly set: <K extends 'logId' | 'logFieldId'>(key: K, value: MetricFields[K]) => void;
  /** Marks the log to choose when it is the field to fix. */
  readonly invalid: { 'aria-invalid'?: true; 'aria-describedby'?: string };
  readonly register: (element: HTMLSelectElement | null) => void;
  readonly t: TranslationFunction;
}

/**
 * What feeds a log metric: one of the writer's logs, in this area or another, and in each period either how many of its
 * items began then or the sum of one of its number or amount fields over them.
 */
function LifeLogFeedFields({ id, fields, logs, set, invalid, register, t }: LifeLogFeedFieldsProps) {
  const chosen = logs.find((each) => String(each.log.id) === fields.logId)?.log;
  const summed = (chosen?.fields ?? []).filter((field) => SUMMED.includes(field.type));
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
      </div>
      <p className="life-muted">{t('lifeLogFeedHelp')}</p>
    </>
  );
}

export default LifeLogFeedFields;

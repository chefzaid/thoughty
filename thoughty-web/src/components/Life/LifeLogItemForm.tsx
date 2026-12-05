import { useId, useRef, useState, type FormEvent } from 'react';

import type { LifeLog, LifeLogField, LifeLogItem, LifeLogItemDraft, LifeLogItemStatus } from '../../services/api';
import type { TranslationFunction } from '../../types';
import { lifeWords, LIFE_TEXT_MAX_LENGTH } from './lifeCells';
import { LOG_ITEM_TITLE_MAX_LENGTH } from './lifeLogFieldDraft';
import { fieldInputText, LIFE_LOG_STATUSES, LIFE_LOG_STATUS_KEYS, parseFieldInput, valueOf } from './lifeLogs';
import { lifeNumberFormat } from './lifeValues';

interface LifeLogItemFormProps {
  readonly log: LifeLog;
  /** The item being edited; undefined to add one. */
  readonly item?: LifeLogItem;
  /** The status a new item starts with: a wish when the list shows the wishlist. */
  readonly initialStatus?: LifeLogItemStatus;
  readonly language: string;
  /** Saves the item; resolves to an error message to show, or null once saved. */
  readonly onSubmit: (draft: LifeLogItemDraft) => Promise<string | null>;
  readonly onCancel: () => void;
  readonly t: TranslationFunction;
}

/** Where the writer must look: the title, the days, or one field. */
type ProblemAt = 'title' | 'dates' | number;

/**
 * An item's form: its title, status, the day it happened (and ended), and a field for each of the log's fields, typed
 * as the field asks (a list for a choice or yes or no, a day, a link, words or a number), checked before it is sent.
 */
function LifeLogItemForm({ log, item, initialStatus = 'done', language, onSubmit, onCancel, t }: LifeLogItemFormProps) {
  const format = lifeNumberFormat(language);
  const words = lifeWords(t);
  const [title, setTitle] = useState(item?.title ?? '');
  const [status, setStatus] = useState<LifeLogItemStatus>(item?.status ?? initialStatus);
  const [days, setDays] = useState({ occurredOn: item?.occurredOn ?? '', endedOn: item?.endedOn ?? '' });
  const [inputs, setInputs] = useState<Record<number, string>>(() =>
    Object.fromEntries(log.fields.map((field) => [field.id, item ? fieldInputText(valueOf(item, field.id), format) : ''])));
  const [problem, setProblem] = useState<{ at: ProblemAt | null; message: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const elements = useRef(new Map<ProblemAt, HTMLElement | null>());
  const id = useId();
  const errorId = `${id}-error`;
  const invalid = (at: ProblemAt) => (problem?.at === at ? { 'aria-invalid': true as const, 'aria-describedby': errorId } : {});
  const keep = (at: ProblemAt) => (element: HTMLElement | null) => {
    elements.current.set(at, element);
  };
  const fail = (at: ProblemAt, message: string) => {
    setProblem({ at, message });
    elements.current.get(at)?.focus();
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!title.trim()) return fail('title', t('lifeLogItemTitleRequired'));
    if (days.endedOn && (!days.occurredOn || days.endedOn < days.occurredOn)) return fail('dates', t('lifeLogItemDatesInvalid'));
    const values: LifeLogItemDraft['values'] = [];
    for (const field of log.fields) {
      const parsed = parseFieldInput(field, inputs[field.id] ?? '', words, format);
      if ('problem' in parsed) return fail(field.id, t('lifeLogFieldProblem', { name: field.name, problem: t(parsed.problem.key, parsed.problem.params) }));
      // A new item sends only what it holds; an edit also clears what was emptied
      if (parsed.input || (item && valueOf(item, field.id))) values.push({ fieldId: field.id, ...(parsed.input ?? { value: null }) });
    }
    setSaving(true);
    setProblem(null);
    const error = await onSubmit({ title: title.trim(), status, occurredOn: days.occurredOn || null, endedOn: days.endedOn || null, values });
    setSaving(false);
    if (error) setProblem({ at: null, message: error });
  };

  const input = (field: LifeLogField) => {
    const common = {
      ref: keep(field.id),
      id: `${id}-field-${field.id}`,
      className: 'life-input',
      value: inputs[field.id] ?? '',
      onChange: (event: { target: { value: string } }) => setInputs((current) => ({ ...current, [field.id]: event.target.value })),
      ...invalid(field.id),
    };
    if (field.type === 'choice' || field.type === 'boolean') {
      const options = field.type === 'choice' ? field.labels : [{ value: 1, label: words.yes }, { value: 0, label: words.no }];
      return (
        <select {...common}>
          <option value="">{t('lifeLogNoValue')}</option>
          {options.map((option) => <option key={option.value} value={String(option.value)}>{option.label}</option>)}
        </select>
      );
    }
    if (field.type === 'text') return <textarea {...common} rows={2} maxLength={LIFE_TEXT_MAX_LENGTH} />;
    if (field.type === 'date') return <input {...common} type="date" min="1900-01-01" max="2100-12-31" />;
    if (field.type === 'link') return <input {...common} type="url" inputMode="url" placeholder="https://" />;
    return <input {...common} inputMode="decimal" />;
  };

  const fieldLabel = (field: LifeLogField) => {
    if (field.type === 'money' && field.unit) return `${field.name} (${field.unit})`;
    if (field.type === 'rating') return `${field.name} (${format(field.minValue ?? 1)}–${format(field.maxValue ?? 5)})`;
    return field.type === 'number' && field.unit ? `${field.name} (${field.unit})` : field.name;
  };

  return (
    <form className="life-form" onSubmit={(event) => void submit(event)} noValidate>
      <fieldset disabled={saving}>
        <legend className="life-form-title">{item ? t('lifeLogItemEditTitle', { title: item.title }) : t('lifeLogItemAddTitle', { log: log.name })}</legend>
        <div className="life-form-grid">
          <label className="life-field life-field--wide" htmlFor={`${id}-title`}>
            <span>{t('lifeLogItemTitle')}</span>
            <input ref={keep('title')} id={`${id}-title`} className="life-input" value={title} maxLength={LOG_ITEM_TITLE_MAX_LENGTH} onChange={(event) => setTitle(event.target.value)} required {...invalid('title')} />
          </label>
          <label className="life-field" htmlFor={`${id}-status`}>
            <span>{t('lifeLogItemStatus')}</span>
            <select id={`${id}-status`} className="life-input" value={status} onChange={(event) => setStatus(event.target.value as LifeLogItemStatus)}>
              {LIFE_LOG_STATUSES.map((value) => <option key={value} value={value}>{t(LIFE_LOG_STATUS_KEYS[value])}</option>)}
            </select>
          </label>
          <label className="life-field" htmlFor={`${id}-occurred`}>
            <span>{t('lifeLogItemOccurredOn')}</span>
            <input ref={keep('dates')} id={`${id}-occurred`} type="date" min="1900-01-01" max="2100-12-31" className="life-input" value={days.occurredOn} onChange={(event) => setDays((current) => ({ ...current, occurredOn: event.target.value }))} {...invalid('dates')} />
          </label>
          <label className="life-field" htmlFor={`${id}-ended`}>
            <span>{t('lifeLogItemEndedOn')}</span>
            <input id={`${id}-ended`} type="date" min="1900-01-01" max="2100-12-31" className="life-input" value={days.endedOn} onChange={(event) => setDays((current) => ({ ...current, endedOn: event.target.value }))} {...invalid('dates')} />
          </label>
          {log.fields.map((field) => (
            <label key={field.id} className={`life-field${field.type === 'text' ? ' life-field--wide' : ''}`} htmlFor={`${id}-field-${field.id}`}>
              <span>{fieldLabel(field)}</span>
              {input(field)}
            </label>
          ))}
        </div>
        {problem && <p id={errorId} className="life-error" role="alert">{problem.message}</p>}
        <div className="life-form-actions">
          <button type="submit" className="life-button life-button--primary">{item ? t('save') : t('lifeLogItemAdd')}</button>
          <button type="button" className="life-button" onClick={onCancel}>{t('cancel')}</button>
        </div>
      </fieldset>
    </form>
  );
}

export default LifeLogItemForm;

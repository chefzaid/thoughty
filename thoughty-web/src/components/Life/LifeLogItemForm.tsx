import { useId, useRef, useState, type FormEvent } from 'react';

import { useAuthenticatedService } from '../../hooks/useAuthenticatedService';
import { createAiService, type LifeLog, type LifeLogField, type LifeLogItem, type LifeLogItemDraft, type LifeLogItemStatus, type LifeLogRepeat } from '../../services/api';
import type { TranslationFunction } from '../../types';
import { pluralPhrase } from '../../utils/pluralPhrase';
import { resolveLanguage } from '../../utils/language';
import { useFeatureFlag } from '../FeatureFlags/featureFlags';
import TagPicker from '../TagPicker/TagPicker';
import { lifeOptions, lifeWords, LIFE_TEXT_MAX_LENGTH, TREND_MARKS } from './lifeCells';
import { logItemAutoTagText, mergeSuggestedLogTags } from './lifeLogAutoTag';
import { LOG_ITEM_TITLE_MAX_LENGTH } from './lifeLogFieldDraft';
import { fieldAsMetric, fieldInputText, LIFE_LOG_REPEAT_KEYS, LIFE_LOG_STATUSES, LIFE_LOG_STATUS_KEYS, parseFieldInput, valueOf } from './lifeLogs';
import { DURATION_UNIT_KEYS } from './lifeMetricSummary';
import { lifeNumberFormat } from './lifeValues';
import { useWriterTags } from './useWriterTags';

interface LifeLogItemFormProps {
  readonly log: LifeLog;
  /** The area's linked diary, if any, so AI tagging respects that diary's AI privacy setting. */
  readonly diaryId?: number | null;
  /** The item being edited; undefined to add one. */
  readonly item?: LifeLogItem;
  /** The status a new item starts with: a wish when the list shows the wishlist. */
  readonly initialStatus?: LifeLogItemStatus;
  readonly language: string;
  /** Saves the item; resolves to an error message to show, or null once saved. */
  readonly onSubmit: (draft: LifeLogItemDraft) => Promise<string | null>;
  readonly onCancel: () => void;
  readonly theme?: 'light' | 'dark';
  readonly t: TranslationFunction;
}

/** Where the writer must look: the title, the days, the repeat, or one field. */
type ProblemAt = 'title' | 'dates' | 'repeat' | number;

/**
 * An item's form: its title, status, the day it happened (and ended), how often it repeats (and until when), its tags
 * (the journal's, one tag concept across entries and logs), and a
 * field for each of the log's fields, typed as the field asks (a list for a choice or yes or no, a day, a link, words or
 * a number), checked before it is sent. A repeating item gets a copy on each day it falls on, added by the server.
 */
function LifeLogItemForm({ log, diaryId = null, item, initialStatus = 'done', language, onSubmit, onCancel, theme = 'dark', t }: LifeLogItemFormProps) {
  const format = lifeNumberFormat(language);
  const resolvedLanguage = resolveLanguage(language);
  const words = lifeWords(t);
  const aiEnabled = useFeatureFlag('ai');
  const aiService = useAuthenticatedService(createAiService);
  const [title, setTitle] = useState(item?.title ?? '');
  const [status, setStatus] = useState<LifeLogItemStatus>(item?.status ?? initialStatus);
  const [days, setDays] = useState({ occurredOn: item?.occurredOn ?? '', endedOn: item?.endedOn ?? '' });
  const [repeat, setRepeat] = useState({ every: item?.repeatEvery ?? '', until: item?.repeatUntil ?? '' });
  const [tags, setTags] = useState<string[]>(item?.tags ?? []);
  const writerTags = useWriterTags();
  const [inputs, setInputs] = useState<Record<number, string>>(() =>
    Object.fromEntries(log.fields.map((field) => [field.id, item ? fieldInputText(valueOf(item, field.id), format) : ''])));
  const [problem, setProblem] = useState<{ at: ProblemAt | null; message: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [suggestingTags, setSuggestingTags] = useState(false);
  const [tagStatus, setTagStatus] = useState('');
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
    if (repeat.every && !days.occurredOn) return fail('dates', t('lifeLogItemRepeatNeedsDay'));
    if (repeat.every && repeat.until && repeat.until < days.occurredOn) return fail('repeat', t('lifeLogItemRepeatUntilInvalid'));
    const values: LifeLogItemDraft['values'] = [];
    for (const field of log.fields) {
      const parsed = parseFieldInput(field, inputs[field.id] ?? '', words, format);
      if ('problem' in parsed) return fail(field.id, t('lifeLogFieldProblem', { name: field.name, problem: t(parsed.problem.key, parsed.problem.params) }));
      // A new item sends only what it holds; an edit also clears what was emptied
      if (parsed.input || (item && valueOf(item, field.id))) values.push({ fieldId: field.id, ...(parsed.input ?? { value: null }) });
    }
    setSaving(true);
    setProblem(null);
    const repeatEvery = (repeat.every || null) as LifeLogRepeat | null;
    const repeatUntil = repeatEvery ? repeat.until || null : null;
    const error = await onSubmit({ title: title.trim(), status, occurredOn: days.occurredOn || null, endedOn: days.endedOn || null, repeatEvery, repeatUntil, tags, values });
    setSaving(false);
    if (error) setProblem({ at: null, message: error });
  };

  const suggestItemTags = async () => {
    const content = logItemAutoTagText(log, title, inputs, words);
    if (!content) return;
    setSuggestingTags(true);
    setProblem(null);
    setTagStatus('');
    const answer = await aiService.suggestTags(content, writerTags, 5, diaryId);
    setSuggestingTags(false);
    if (!answer.data) {
      setProblem({ at: null, message: t(answer.refusal ?? 'suggestTagsFailed') });
      return;
    }
    const merged = mergeSuggestedLogTags(tags, answer.data);
    if (merged.added > 0) {
      setTags(merged.tags);
      setTagStatus(pluralPhrase(t, 'lifeLogAutoTagAdded', merged.added, resolvedLanguage));
    } else {
      setTagStatus(t('lifeLogAutoTagNone'));
    }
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
    if (field.type === 'choice' || field.type === 'boolean' || field.type === 'frequency' || field.type === 'trend') {
      const options = lifeOptions(fieldAsMetric(field), words).map((option) => (
        field.type === 'trend'
          ? { value: option.value, label: `${TREND_MARKS[option.value + 2]} · ${option.label}` }
          : option
      ));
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
    if (field.type === 'duration') return <input {...common} inputMode={field.unit === 'hours' ? 'text' : 'decimal'} placeholder={field.unit === 'hours' ? '1:30' : undefined} />;
    return <input {...common} inputMode="decimal" />;
  };

  const fieldLabel = (field: LifeLogField) => {
    if (field.type === 'money' && field.unit) return `${field.name} (${field.unit})`;
    if (field.type === 'rating') return `${field.name} (${format(field.minValue ?? 1)}–${format(field.maxValue ?? 5)})`;
    if (field.type === 'duration' && field.unit && field.unit in DURATION_UNIT_KEYS) {
      return `${field.name} (${t(DURATION_UNIT_KEYS[field.unit as keyof typeof DURATION_UNIT_KEYS])})`;
    }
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
          <label className="life-field" htmlFor={`${id}-repeat`}>
            <span>{t('lifeLogItemRepeat')}</span>
            <select id={`${id}-repeat`} className="life-input" value={repeat.every} onChange={(event) => setRepeat((current) => ({ ...current, every: event.target.value }))}>
              <option value="">{t('lifeLogItemRepeatNever')}</option>
              {(Object.keys(LIFE_LOG_REPEAT_KEYS) as LifeLogRepeat[]).map((every) => <option key={every} value={every}>{t(LIFE_LOG_REPEAT_KEYS[every])}</option>)}
            </select>
          </label>
          {repeat.every && (
            <label className="life-field" htmlFor={`${id}-until`}>
              <span>{t('lifeLogItemRepeatUntil')}</span>
              <input ref={keep('repeat')} id={`${id}-until`} type="date" min="1900-01-01" max="2100-12-31" className="life-input" value={repeat.until} onChange={(event) => setRepeat((current) => ({ ...current, until: event.target.value }))} {...invalid('repeat')} />
            </label>
          )}
          <div className="life-field life-field--wide">
            <div className="life-log-tags-header">
              <span>{t('lifeLogItemTags')}</span>
              {aiEnabled && (
                <button
                  type="button"
                  className="life-button life-button--compact"
                  disabled={suggestingTags || !title.trim()}
                  title={t('autoTagDescription')}
                  onClick={() => void suggestItemTags()}
                >
                  <span className="codicon codicon-sparkle" aria-hidden="true" />{' '}
                  {suggestingTags ? t('suggestingTags') : t('suggestTags')}
                </button>
              )}
            </div>
            <TagPicker availableTags={writerTags} selectedTags={tags} onChange={setTags} allowNew placeholder={t('lifeLogItemTagsPlaceholder')} theme={theme} t={t} />
            {tagStatus && <p className="life-muted" role="status" aria-live="polite">{tagStatus}</p>}
          </div>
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

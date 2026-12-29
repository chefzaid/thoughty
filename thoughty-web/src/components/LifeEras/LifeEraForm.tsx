import { useId, useRef, useState, type FormEvent } from 'react';

import type { LifeArea, LifeEra, LifeEraDraft } from '../../services/api';
import type { TranslationFunction } from '../../types';

const NAME_MAX_LENGTH = 50;
const EMOJI_MAX_LENGTH = 16;
const NOTE_MAX_LENGTH = 500;
const STATE_MAX_LENGTH = 50;
/** A state is named in formulas between double quotes, so it holds no quote, bracket or brace. */
const STATE_REFUSED = /["[\]{}]/;
const DEFAULT_COLOR = '#6366F1';

interface LifeEraFormProps {
  /** The era being edited; undefined to add one. */
  readonly era?: LifeEra;
  /** Saves the draft; resolves to an error message to show, or null once saved. */
  readonly onSubmit: (draft: LifeEraDraft) => Promise<string | null>;
  readonly onCancel?: () => void;
  readonly disabled?: boolean;
  /** The writer's Life tracking areas, while Life tracking is on: the era can then belong to one and name a state. */
  readonly areas?: readonly LifeArea[];
  /** The states the writer's eras already name, offered as the state is typed. */
  readonly states?: readonly string[];
  readonly isDark: boolean;
  readonly t: TranslationFunction;
}

type Problem = { field: 'name' | 'start' | 'end' | 'state' | null; message: string } | null;

/**
 * The fields of a life era: a name and a start date, with an optional end (none while ongoing), emoji, colour and note;
 * while Life tracking is on, the area it belongs to and the state it is (a state span, ADR 0029 › Life timeline, events
 * and state spans).
 */
function LifeEraForm({ era, onSubmit, onCancel, disabled = false, areas, states = [], isDark, t }: LifeEraFormProps) {
  const [name, setName] = useState(era?.name ?? '');
  const [startDate, setStartDate] = useState(era?.startDate ?? '');
  const [endDate, setEndDate] = useState(era?.endDate ?? '');
  const [emoji, setEmoji] = useState(era?.emoji ?? '');
  const [useColor, setUseColor] = useState(Boolean(era?.color));
  const [color, setColor] = useState(era?.color ?? DEFAULT_COLOR);
  const [note, setNote] = useState(era?.note ?? '');
  const [areaId, setAreaId] = useState(era?.areaId ? String(era.areaId) : '');
  const [state, setState] = useState(era?.state ?? '');
  const [rating, setRating] = useState(era?.rating ? String(era.rating) : '');
  const [problem, setProblem] = useState<Problem>(null);
  const [saving, setSaving] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const startRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLInputElement>(null);
  const stateRef = useRef<HTMLInputElement>(null);
  const id = useId();
  const field = (suffix: string) => `${id}-${suffix}`;
  const theme = isDark ? 'dark' : 'light';
  const errorId = field('error');

  /** The first field the reader must fix, with what is wrong; null when the draft can be saved. */
  const check = (trimmedName: string): Problem => {
    if (!trimmedName) return { field: 'name', message: t('lifeEraNameRequired') };
    if (!startDate) return { field: 'start', message: t('lifeEraStartRequired') };
    if (endDate && endDate < startDate) return { field: 'end', message: t('lifeEraEndBeforeStart') };
    if (STATE_REFUSED.test(state)) return { field: 'state', message: t('lifeEraStateInvalid') };
    return null;
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const trimmedName = name.trim();
    const invalidDraft = check(trimmedName);
    if (invalidDraft) {
      setProblem(invalidDraft);
      const fieldRefs = { name: nameRef, start: startRef, end: endRef, state: stateRef };
      if (invalidDraft.field) fieldRefs[invalidDraft.field].current?.focus();
      return;
    }

    setSaving(true);
    setProblem(null);
    const error = await onSubmit({
      name: trimmedName,
      startDate,
      endDate: endDate || null,
      emoji: emoji.trim() || null,
      color: useColor ? color.toUpperCase() : null,
      note: note.trim() || null,
      // Without Life tracking the form leaves the area, state and quality rating as they were
      ...(areas ? { areaId: areaId ? Number(areaId) : null, state: state.trim() || null, rating: rating ? Number(rating) : null } : {}),
    });
    setSaving(false);
    if (error) {
      setProblem({ field: null, message: error });
      return;
    }
    if (!era) {
      setName('');
      setStartDate('');
      setEndDate('');
      setEmoji('');
      setUseColor(false);
      setNote('');
      setAreaId('');
      setState('');
      setRating('');
    }
  };

  const invalid = (target: NonNullable<Problem>['field']) => (problem?.field === target
    ? { 'aria-invalid': true as const, 'aria-describedby': errorId }
    : {});

  return (
    <form className={`life-era-form ${theme}`} onSubmit={(event) => void submit(event)} noValidate>
      <fieldset disabled={disabled || saving}>
        <legend className="life-era-form-title">
          {era ? t('lifeEraEditTitle', { name: era.name }) : t('lifeEraAddTitle')}
        </legend>
        <div className="life-era-form-grid">
          <label className="life-era-field life-era-field--wide" htmlFor={field('name')}>
            <span>{t('lifeEraName')}</span>
            <input
              ref={nameRef}
              id={field('name')}
              type="text"
              className={`setting-input ${theme}`}
              value={name}
              maxLength={NAME_MAX_LENGTH}
              placeholder={t('lifeEraNamePlaceholder')}
              onChange={(event) => setName(event.target.value)}
              required
              {...invalid('name')}
            />
          </label>
          <label className="life-era-field" htmlFor={field('emoji')}>
            <span>{t('lifeEraEmoji')}</span>
            <input
              id={field('emoji')}
              type="text"
              className={`setting-input ${theme}`}
              value={emoji}
              maxLength={EMOJI_MAX_LENGTH}
              placeholder="🎓"
              onChange={(event) => setEmoji(event.target.value)}
            />
          </label>
          <label className="life-era-field" htmlFor={field('start')}>
            <span>{t('lifeEraStart')}</span>
            <input
              ref={startRef}
              id={field('start')}
              type="date"
              className={`setting-input ${theme}`}
              value={startDate}
              onChange={(event) => setStartDate(event.target.value)}
              required
              {...invalid('start')}
            />
          </label>
          <div className="life-era-field">
            <label htmlFor={field('end')}>{t('lifeEraEnd')}</label>
            <input
              ref={endRef}
              id={field('end')}
              type="date"
              className={`setting-input ${theme}`}
              value={endDate}
              min={startDate || undefined}
              onChange={(event) => setEndDate(event.target.value)}
              aria-describedby={problem?.field === 'end' ? `${field('end-help')} ${errorId}` : field('end-help')}
              aria-invalid={problem?.field === 'end' ? true : undefined}
            />
            <small id={field('end-help')} className="life-era-muted">{t('lifeEraEndHelp')}</small>
          </div>
          <div className="life-era-field life-era-color">
            <label className="life-era-check" htmlFor={field('use-color')}>
              <input id={field('use-color')} type="checkbox" checked={useColor} onChange={(event) => setUseColor(event.target.checked)} />
              {t('lifeEraUseColor')}
            </label>
            {useColor && (
              <input
                type="color"
                aria-label={t('lifeEraColor')}
                value={color}
                onChange={(event) => setColor(event.target.value)}
              />
            )}
          </div>
          {areas && (
            <>
              <label className="life-era-field" htmlFor={field('area')}>
                <span>{t('lifeEraArea')}</span>
                <select id={field('area')} className={`setting-input ${theme}`} value={areaId} onChange={(event) => setAreaId(event.target.value)}>
                  <option value="">{t('lifeEraNoArea')}</option>
                  {areas.filter((area) => !area.archived || String(area.id) === areaId).map((area) => (
                    <option key={area.id} value={area.id}>{[area.icon, area.name].filter(Boolean).join(' ')}</option>
                  ))}
                </select>
              </label>
              <div className="life-era-field">
                <label htmlFor={field('state')}>{t('lifeEraState')}</label>
                <input
                  ref={stateRef}
                  id={field('state')}
                  type="text"
                  className={`setting-input ${theme}`}
                  value={state}
                  maxLength={STATE_MAX_LENGTH}
                  list={field('states')}
                  placeholder={t('lifeEraStatePlaceholder')}
                  onChange={(event) => setState(event.target.value)}
                  aria-describedby={problem?.field === 'state' ? `${field('state-help')} ${errorId}` : field('state-help')}
                  aria-invalid={problem?.field === 'state' ? true : undefined}
                />
                <datalist id={field('states')}>
                  {states.map((each) => <option key={each} value={each} />)}
                </datalist>
                <small id={field('state-help')} className="life-era-muted">{t('lifeEraStateHelp')}</small>
              </div>
              <div className="life-era-field">
                <label htmlFor={field('rating')}>{t('lifeEraRating')}</label>
                <select
                  id={field('rating')}
                  className={`setting-input ${theme}`}
                  value={rating}
                  onChange={(event) => setRating(event.target.value)}
                  aria-describedby={field('rating-help')}
                >
                  <option value="">{t('lifeEraNoRating')}</option>
                  {[1, 2, 3, 4, 5].map((value) => (
                    <option key={value} value={value}>{t('lifeEraRatingOutOf', { rating: value })}</option>
                  ))}
                </select>
                <small id={field('rating-help')} className="life-era-muted">{t('lifeEraRatingHelp')}</small>
              </div>
            </>
          )}
          <label className="life-era-field life-era-field--full" htmlFor={field('note')}>
            <span>{t('lifeEraNote')}</span>
            <textarea
              id={field('note')}
              className={`setting-input ${theme}`}
              value={note}
              rows={2}
              maxLength={NOTE_MAX_LENGTH}
              onChange={(event) => setNote(event.target.value)}
            />
          </label>
        </div>
        {problem && <p id={errorId} className="life-era-error" role="alert">{problem.message}</p>}
        <div className="life-era-actions">
          <button type="submit" className="life-era-primary">
            <span className={`codicon ${era ? 'codicon-save' : 'codicon-add'}`} aria-hidden="true" />
            {era ? t('lifeEraSaveChanges') : t('lifeEraAdd')}
          </button>
          {onCancel && (
            <button type="button" className="life-era-secondary" onClick={onCancel}>{t('cancel')}</button>
          )}
        </div>
      </fieldset>
    </form>
  );
}

export default LifeEraForm;

import { useId, useRef, useState, type FormEvent } from 'react';

import type { LifeArea, LifeAreaDraft, LifeEra } from '../../services/api';
import type { TranslationFunction } from '../../types';
import { datesDraft, datesFields } from './lifeDates';
import LifeDatesFields from './LifeDatesFields';
import LifeScoreWeightField from './LifeScoreWeightField';

/** The API's limits on an area's fields. */
const NAME_MAX_LENGTH = 50;
const ICON_MAX_LENGTH = 16;
const DESCRIPTION_MAX_LENGTH = 500;
const DEFAULT_COLOR = '#2A9D8F';

interface LifeAreaFormProps {
  /** The area being edited; undefined to add one. */
  readonly area?: LifeArea;
  /** The writer's life eras, which the area's dates can follow. */
  readonly eras?: readonly LifeEra[];
  /** Saves the draft; resolves to an error message to show, or null once saved. */
  readonly onSubmit: (draft: LifeAreaDraft) => Promise<string | null>;
  readonly onCancel: () => void;
  readonly t: TranslationFunction;
}

/** An area's fields: a name, with an optional emoji, accent colour and description, and when it is tracked. */
function LifeAreaForm({ area, eras = [], onSubmit, onCancel, t }: LifeAreaFormProps) {
  const [name, setName] = useState(area?.name ?? '');
  const [icon, setIcon] = useState(area?.icon ?? '');
  const [useColor, setUseColor] = useState(Boolean(area?.color));
  const [color, setColor] = useState(area?.color ?? DEFAULT_COLOR);
  const [description, setDescription] = useState(area?.description ?? '');
  const [dates, setDates] = useState(() => datesFields(area));
  const [scoreWeight, setScoreWeight] = useState(area?.scoreWeight ?? 1);
  const [sensitive, setSensitive] = useState(area?.sensitive ?? false);
  const [problem, setProblem] = useState<{ on: 'name' | 'dates' | null; message: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const id = useId();
  const errorId = `${id}-error`;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setProblem({ on: 'name', message: t('lifeAreaNameRequired') });
      nameRef.current?.focus();
      return;
    }
    const checked = datesDraft(dates);
    if ('problem' in checked) {
      setProblem({ on: 'dates', message: t(checked.problem) });
      return;
    }
    setSaving(true);
    setProblem(null);
    const error = await onSubmit({
      name: trimmed,
      icon: icon.trim() || null,
      color: useColor ? color.toUpperCase() : null,
      description: description.trim() || null,
      ...checked.dates,
      scoreWeight,
      sensitive,
    });
    setSaving(false);
    if (error) setProblem({ on: null, message: error });
  };

  return (
    <form className="life-form" onSubmit={(event) => void submit(event)} noValidate>
      <fieldset disabled={saving}>
        <legend className="life-form-title">{area ? t('lifeAreaEditTitle', { name: area.name }) : t('lifeAreaAddTitle')}</legend>
        <div className="life-form-grid">
          <label className="life-field life-field--wide" htmlFor={`${id}-name`}>
            <span>{t('lifeAreaName')}</span>
            <input
              ref={nameRef}
              id={`${id}-name`}
              type="text"
              className="life-input"
              value={name}
              maxLength={NAME_MAX_LENGTH}
              placeholder={t('lifeAreaNamePlaceholder')}
              onChange={(event) => setName(event.target.value)}
              required
              aria-invalid={problem?.on === 'name' ? true : undefined}
              aria-describedby={problem?.on === 'name' ? errorId : undefined}
            />
          </label>
          <label className="life-field" htmlFor={`${id}-icon`}>
            <span>{t('lifeAreaIcon')}</span>
            <input
              id={`${id}-icon`}
              type="text"
              className="life-input"
              value={icon}
              maxLength={ICON_MAX_LENGTH}
              placeholder="🏃"
              onChange={(event) => setIcon(event.target.value)}
            />
          </label>
          <div className="life-field">
            <label className="life-check">
              <input type="checkbox" checked={useColor} onChange={(event) => setUseColor(event.target.checked)} />
              <span>{t('lifeAreaUseColor')}</span>
            </label>
            <input
              type="color"
              className="life-color"
              value={color}
              disabled={!useColor}
              aria-label={t('lifeAreaColor')}
              onChange={(event) => setColor(event.target.value)}
            />
          </div>
          <label className="life-field life-field--full" htmlFor={`${id}-description`}>
            <span>{t('lifeAreaDescription')}</span>
            <textarea
              id={`${id}-description`}
              className="life-input privacy-text"
              rows={2}
              value={description}
              maxLength={DESCRIPTION_MAX_LENGTH}
              placeholder={t('lifeAreaDescriptionPlaceholder')}
              onChange={(event) => setDescription(event.target.value)}
            />
          </label>
          <LifeScoreWeightField id={id} of="area" value={scoreWeight} onChange={setScoreWeight} t={t} />
          <div className="life-field life-field--full">
            <label className="life-check">
              <input type="checkbox" checked={sensitive} onChange={(event) => setSensitive(event.target.checked)} aria-describedby={`${id}-sensitive-help`} />
              <span>{t('lifeAreaSensitive')}</span>
            </label>
            <p id={`${id}-sensitive-help`} className="life-muted">{t('lifeAreaSensitiveHelp')}</p>
          </div>
        </div>
        <LifeDatesFields id={`${id}-dates`} fields={dates} onChange={setDates} eras={eras} errorId={problem?.on === 'dates' ? errorId : undefined} t={t} />
        {problem && <p id={errorId} className="life-error" role="alert">{problem.message}</p>}
        <div className="life-form-actions">
          <button type="submit" className="life-button life-button--primary">{area ? t('save') : t('lifeAreaAdd')}</button>
          <button type="button" className="life-button" onClick={onCancel}>{t('cancel')}</button>
        </div>
      </fieldset>
    </form>
  );
}

export default LifeAreaForm;

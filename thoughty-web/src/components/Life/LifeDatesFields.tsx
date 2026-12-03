import type { LifeEra } from '../../services/api';
import type { TranslationFunction } from '../../types';
import type { DatesFields } from './lifeDates';

interface LifeDatesFieldsProps {
  readonly id: string;
  readonly fields: DatesFields;
  readonly onChange: (fields: DatesFields) => void;
  /** The writer's life eras, which the dates can follow. */
  readonly eras: readonly LifeEra[];
  /** Set when these fields are the ones to fix: the id of the message that says why. */
  readonly errorId?: string;
  readonly t: TranslationFunction;
}

/**
 * When an area or a metric is tracked: all the time, between two dates (either may be left empty), or during one of the
 * writer's life eras, whose dates it then follows. Periods outside are not counted as missing.
 */
function LifeDatesFields({ id, fields, onChange, eras, errorId, t }: LifeDatesFieldsProps) {
  const set = (changes: Partial<DatesFields>) => onChange({ ...fields, ...changes });
  const invalid = errorId ? { 'aria-invalid': true as const, 'aria-describedby': errorId } : {};
  const modes = [
    { value: 'always', label: t('lifeDatesAlways') },
    { value: 'dates', label: t('lifeDatesBetween') },
    { value: 'era', label: t('lifeDatesEra') },
  ] as const;

  return (
    <fieldset className="life-dates">
      <legend>{t('lifeDates')}</legend>
      <div className="life-dates-modes">
        {modes.map((mode) => (
          <label key={mode.value} className="life-check">
            <input type="radio" name={`${id}-dates`} value={mode.value} checked={fields.mode === mode.value} onChange={() => set({ mode: mode.value })} />
            <span>{mode.label}</span>
          </label>
        ))}
      </div>
      {fields.mode === 'dates' && (
        <div className="life-form-grid">
          <label className="life-field" htmlFor={`${id}-starts`}>
            <span>{t('lifeDatesFrom')}</span>
            <input id={`${id}-starts`} type="date" className="life-input" min="1900-01-01" max="2100-12-31" value={fields.startsOn} onChange={(event) => set({ startsOn: event.target.value })} {...invalid} />
          </label>
          <label className="life-field" htmlFor={`${id}-ends`}>
            <span>{t('lifeDatesUntil')}</span>
            <input id={`${id}-ends`} type="date" className="life-input" min="1900-01-01" max="2100-12-31" value={fields.endsOn} onChange={(event) => set({ endsOn: event.target.value })} {...invalid} />
          </label>
        </div>
      )}
      {fields.mode === 'era' && (eras.length === 0 ? <p className="life-muted">{t('lifeDatesNoEras')}</p> : (
        <label className="life-field" htmlFor={`${id}-era`}>
          <span>{t('lifeDatesEraPick')}</span>
          <select id={`${id}-era`} className="life-input" value={fields.eraId} onChange={(event) => set({ eraId: event.target.value })} {...invalid}>
            <option value="" disabled />
            {eras.map((era) => <option key={era.id} value={String(era.id)}>{era.emoji ? `${era.emoji} ${era.name}` : era.name}</option>)}
          </select>
        </label>
      ))}
      {fields.mode !== 'always' && <p className="life-muted">{t('lifeDatesHelp')}{fields.mode === 'dates' && ` ${t('lifeDatesOpenHelp')}`}</p>}
    </fieldset>
  );
}

export default LifeDatesFields;

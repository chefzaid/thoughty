import { useId } from 'react';

import type { LifeEventImpact, LifeEventMark } from '../../services/api';
import type { TranslationFunction } from '../../types';
import { useFeatureFlag } from '../FeatureFlags/featureFlags';
import { LIFE_EVENT_IMPACTS, impactLabelKey } from './lifeTimeline';
import { useLifeAreas } from './useLife';

/** The life event a new entry becomes once saved, from the Achievement or Misfortune template. */
export type LifeEventDraft = LifeEventMark;

interface LifeEventComposerFieldProps {
  /** Prefix for the field's ids; it must not start with `entry-`, which entry cards use. */
  readonly id: string;
  /** The mark the entry gets once saved, set by the Achievement or Misfortune template; none shows nothing. */
  readonly value: LifeEventDraft | null;
  /** Set only while Life tracking is on: without it, nothing shows. */
  readonly onChange?: (value: LifeEventDraft | null) => void;
  /** Whether the entry is being sealed as a time capsule, which is not marked while sealed: nothing shows then. */
  readonly sealed: boolean;
  readonly inputClass: string;
  readonly theme?: 'light' | 'dark';
  readonly t: TranslationFunction;
}

/**
 * The life event a new entry becomes once saved (ADR 0029 › Life timeline, events and state spans), offered by the
 * built-in Achievement and Misfortune templates: how it weighed and the area it belongs to, both changeable, or **Don’t
 * mark it**. The entry is marked right after it is saved, as **Mark as a life event** would.
 */
export default function LifeEventComposerField({ value, onChange, sealed, ...props }: LifeEventComposerFieldProps) {
  const lifeErp = useFeatureFlag('lifeErp');
  if (!lifeErp || !value || !onChange || sealed) return null;
  return <MarkFields value={value} onChange={onChange} {...props} />;
}

function MarkFields({ id, value, onChange, inputClass, theme, t }: Omit<LifeEventComposerFieldProps, 'sealed'> & Readonly<{ value: LifeEventDraft; onChange: (value: LifeEventDraft | null) => void }>) {
  const hintId = useId();
  const areas = useLifeAreas();
  const isLight = theme === 'light';
  const labelClass = `text-xs ${isLight ? 'text-gray-600' : 'text-gray-400'}`;
  const shown = (areas.data?.areas ?? []).filter((area) => !area.archived || area.id === value.areaId);
  return (
    <fieldset className="flex flex-wrap items-end gap-3" aria-describedby={hintId}>
      <legend className={`mb-1 text-sm font-medium ${isLight ? 'text-gray-700' : 'text-gray-300'}`}>
        <span className="codicon codicon-milestone mr-2" aria-hidden="true" />
        {t('lifeEventComposerTitle')}
      </legend>
      <div className="flex flex-col gap-1">
        <label htmlFor={`${id}-impact`} className={labelClass}>{t('lifeEventImpact')}</label>
        <select
          id={`${id}-impact`}
          value={value.impact}
          onChange={(event) => onChange({ ...value, impact: Number(event.target.value) as LifeEventImpact })}
          className={`${inputClass} w-40`}
        >
          {LIFE_EVENT_IMPACTS.map((impact) => <option key={impact} value={impact}>{t(impactLabelKey(impact))}</option>)}
        </select>
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor={`${id}-area`} className={labelClass}>{t('lifeEventArea')}</label>
        <select
          id={`${id}-area`}
          value={value.areaId ?? ''}
          onChange={(event) => onChange({ ...value, areaId: event.target.value ? Number(event.target.value) : null })}
          className={`${inputClass} w-48`}
        >
          <option value="">{t('lifeEventNoArea')}</option>
          {shown.map((area) => <option key={area.id} value={area.id}>{[area.icon, area.name].filter(Boolean).join(' ')}</option>)}
        </select>
      </div>
      <button
        type="button"
        onClick={() => onChange(null)}
        className={`rounded border px-3 py-2 text-sm ${isLight ? 'border-gray-300 text-gray-700 hover:bg-gray-100' : 'border-gray-600 text-gray-200 hover:bg-gray-700'}`}
      >
        {t('lifeEventComposerDrop')}
      </button>
      <p id={hintId} className={`basis-full ${labelClass}`}>{t('lifeEventComposerHint')}</p>
    </fieldset>
  );
}

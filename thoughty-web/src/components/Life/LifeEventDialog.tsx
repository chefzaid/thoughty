import { useId, useRef, useState, type FormEvent } from 'react';

import { useDialogFocus } from '../../hooks/useDialogFocus';
import type { LifeEvent, LifeEventImpact } from '../../services/api';
import type { TranslationFunction } from '../../types';
import type { Language } from '../../utils/translations';
import { mutedTextClass } from '../../utils/tintedText';
import { formatEntryDay } from '../ShareLinks/shareLinkText';
import { LIFE_EVENT_IMPACTS, impactLabelKey } from './lifeTimeline';
import { useLifeAreas } from './useLife';
import { useLifeEventActions } from './useLifeEvents';

interface LifeEventDialogProps {
  readonly entry: { readonly id: number; readonly date: string; readonly title?: string | null };
  /** The entry's mark, to change or take off; null to mark it. */
  readonly event: LifeEvent | null;
  readonly isDark: boolean;
  readonly language: Language;
  readonly onClose: () => void;
  readonly t: TranslationFunction;
}

/**
 * Marks an entry as a life event (ADR 0029 › Life timeline, events and state spans): the area it belongs to, or none,
 * and how it weighed, from very hard to very good; a mark is changed or taken off here too, and the entry stays as it
 * is. Focus starts on the area; Tab stays inside and Escape closes it, as in every modal dialog.
 */
export default function LifeEventDialog({ entry, event, isDark, language, onClose, t }: LifeEventDialogProps) {
  const areas = useLifeAreas();
  const actions = useLifeEventActions();
  const [areaId, setAreaId] = useState<string>(event?.areaId ? String(event.areaId) : '');
  const [impact, setImpact] = useState<LifeEventImpact>(event?.impact ?? 1);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const dialogRef = useRef<HTMLFormElement>(null);
  const areaRef = useRef<HTMLSelectElement>(null);
  const id = useId();

  useDialogFocus({ isOpen: true, dialogRef, initialFocusRef: areaRef, onClose });

  const finish = async (work: Promise<string | null>) => {
    if (saving) return;
    setSaving(true);
    const problem = await work;
    setSaving(false);
    if (problem) setError(t(problem));
    else onClose();
  };
  const submit = (formEvent: FormEvent) => {
    formEvent.preventDefault();
    void finish(actions.mark(entry.id, { impact, areaId: areaId ? Number(areaId) : null }));
  };

  const shown = (areas.data?.areas ?? []).filter((area) => !area.archived || String(area.id) === areaId);
  const subject = [formatEntryDay(entry.date, language), entry.title?.trim()].filter(Boolean).join(' · ');
  const panelClass = isDark ? 'border-gray-700 bg-gray-800 text-gray-100' : 'border-gray-200 bg-white text-gray-900';
  const lineClass = isDark ? 'border-gray-700' : 'border-gray-200';
  const secondaryButtonClass = isDark ? 'border-gray-600 text-gray-200 hover:bg-gray-700' : 'border-gray-300 text-gray-700 hover:bg-gray-100';
  const fieldClass = isDark ? 'border-gray-600 bg-gray-900 text-gray-100' : 'border-gray-300 bg-white text-gray-900';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop: a pointer target only; keyboard users close with Escape or Cancel. */}
      <button type="button" className="absolute inset-0 cursor-default bg-black/60" onClick={onClose} aria-hidden="true" tabIndex={-1} />
      <form
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${id}-title`}
        onSubmit={submit}
        noValidate
        className={`relative z-10 m-0 flex w-full max-w-md flex-col overflow-hidden rounded-lg border p-0 shadow-2xl ${panelClass}`}
      >
        <header className={`border-b px-5 py-4 ${lineClass}`}>
          <h3 id={`${id}-title`} className="text-lg font-semibold">{t(event ? 'lifeEventEditTitle' : 'lifeEventMarkTitle')}</h3>
          <p className={`mt-1 text-sm privacy-text ${mutedTextClass(isDark)}`}>{subject}</p>
        </header>
        <div className="space-y-4 px-5 py-4 text-sm">
          <p className={mutedTextClass(isDark)}>{t('lifeEventDialogHelp')}</p>
          <div className="space-y-1">
            <label htmlFor={`${id}-area`} className="block font-medium">{t('lifeEventArea')}</label>
            <select
              ref={areaRef}
              id={`${id}-area`}
              value={areaId}
              onChange={(change) => setAreaId(change.target.value)}
              className={`w-full rounded border px-3 py-2 ${fieldClass}`}
            >
              <option value="">{t('lifeEventNoArea')}</option>
              {shown.map((area) => <option key={area.id} value={area.id}>{[area.icon, area.name].filter(Boolean).join(' ')}</option>)}
            </select>
          </div>
          <fieldset className="space-y-2">
            <legend className="font-medium">{t('lifeEventImpact')}</legend>
            <div className="flex flex-wrap gap-2">
              {LIFE_EVENT_IMPACTS.map((each) => (
                <label key={each} className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 ${secondaryButtonClass}`}>
                  <input type="radio" name={`${id}-impact`} value={each} checked={impact === each} onChange={() => setImpact(each)} />
                  {t(impactLabelKey(each))}
                </label>
              ))}
            </div>
          </fieldset>
          {error && <p role="alert" className={isDark ? 'text-red-300' : 'text-red-700'}>{error}</p>}
        </div>
        <footer className={`flex flex-wrap justify-end gap-3 border-t px-5 py-4 ${lineClass}`}>
          {event && (
            <button type="button" onClick={() => void finish(actions.unmark(entry.id))} className={`mr-auto rounded border px-4 py-2 text-sm ${secondaryButtonClass}`}>
              {t('lifeEventUnmark')}
            </button>
          )}
          <button type="button" onClick={onClose} className={`rounded border px-4 py-2 text-sm transition-colors ${secondaryButtonClass}`}>
            {t('cancel')}
          </button>
          <button
            type="submit"
            aria-disabled={saving}
            className="rounded bg-sky-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-sky-800 aria-disabled:cursor-wait aria-disabled:opacity-60"
          >
            {t(event ? 'lifeEventSave' : 'lifeEventMark')}
          </button>
        </footer>
      </form>
    </div>
  );
}

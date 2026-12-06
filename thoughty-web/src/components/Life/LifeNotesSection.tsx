import { useId, useState } from 'react';

import type { LifeArea, LifeEntryLink, LifeMetric } from '../../services/api';
import type { TranslationFunction } from '../../types';
import { writersToday } from '../../utils/entryDate';
import type { Language } from '../../utils/translations';
import LifeNoteForm from './LifeNoteForm';
import LifeNoteLinks from './LifeNoteLinks';
import { periodOfDay, shiftPeriod } from './lifeSequence';
import { lifePeriodText } from './lifeStatsFormat';
import { useLifeEntryLinks, useLifeNoteActions } from './useLifeLinks';

/** How many recent periods a note can be written about from here, by frequency: two weeks of days, a year of months… */
const RECENT_PERIODS: Record<LifeMetric['frequency'], number> = { day: 14, week: 12, month: 12, quarter: 8, year: 5 };

interface LifeNotesSectionProps {
  readonly area: LifeArea;
  /** The area's metrics; notes are written about the tracked ones. */
  readonly metrics: readonly LifeMetric[];
  readonly language: Language;
  readonly onReport: (outcome: string | null, done: string) => void;
  readonly t: TranslationFunction;
}

/**
 * The area's notes on values (ADR 0029 › Links and check-ins): journal entries written about one period of a metric,
 * each opening in the journal, and a form that writes a new one about a recent period of a tracked metric.
 */
function LifeNotesSection({ area, metrics, language, onReport, t }: LifeNotesSectionProps) {
  const links = useLifeEntryLinks();
  const notes = useLifeNoteActions();
  const tracked = metrics.filter((metric) => !metric.archived);
  const [writing, setWriting] = useState(false);
  const [metricId, setMetricId] = useState('');
  const [period, setPeriod] = useState('');
  const id = useId();
  const chosen = tracked.find((metric) => String(metric.id) === metricId) ?? tracked[0];
  const periods = chosen
    ? Array.from({ length: RECENT_PERIODS[chosen.frequency] }, (_, index) => shiftPeriod(chosen.frequency, periodOfDay(chosen.frequency, writersToday()), -index))
    : [];
  const chosenPeriod = periods.includes(period) ? period : periods[0] ?? '';
  const own = (links.data ?? []).filter((link) => link.areaId === area.id);

  const write = async (text: string) => {
    if (!chosen) return null;
    const outcome = await notes.write(chosen, chosenPeriod, text, area.diaryId);
    if (!outcome) {
      setWriting(false);
      onReport(null, t('lifeNoteSaved', { value: `${chosen.name} · ${lifePeriodText(chosen.frequency, chosenPeriod, language, t)}` }));
    }
    return outcome;
  };

  const unlink = async (link: LifeEntryLink) => {
    const outcome = await notes.unlink(link.id);
    onReport(outcome, t('lifeNoteUnlinked'));
  };

  return (
    <section className="life-section" aria-labelledby={`${id}-title`}>
      <div className="life-section-header">
        <h2 id={`${id}-title`} className="life-section-title">{t('lifeNotes')}</h2>
        {!writing && tracked.length > 0 && (
          <button type="button" className="life-button" onClick={() => setWriting(true)}>{t('lifeNoteWrite')}</button>
        )}
      </div>
      <p className="life-muted">{t('lifeNotesHelp')}</p>
      {writing && chosen && (
        <LifeNoteForm legend={t('lifeNoteWriteTitle')} onSave={write} onCancel={() => setWriting(false)} t={t}>
          <div className="life-form-grid">
            <label className="life-field" htmlFor={`${id}-metric`}>
              <span>{t('lifeMetric')}</span>
              <select id={`${id}-metric`} className="life-input" value={chosen.id} onChange={(event) => setMetricId(event.target.value)}>
                {tracked.map((metric) => <option key={metric.id} value={metric.id}>{metric.name}</option>)}
              </select>
            </label>
            <label className="life-field" htmlFor={`${id}-period`}>
              <span>{t('lifeNotePeriod')}</span>
              <select id={`${id}-period`} className="life-input" value={chosenPeriod} onChange={(event) => setPeriod(event.target.value)}>
                {periods.map((item) => <option key={item} value={item}>{lifePeriodText(chosen.frequency, item, language, t)}</option>)}
              </select>
            </label>
          </div>
        </LifeNoteForm>
      )}
      {links.isError && <p className="life-error" role="alert">{t('lifeLoadFailed')}</p>}
      {links.data && (own.length > 0
        ? <LifeNoteLinks links={own} named language={language} onUnlink={(link) => void unlink(link)} t={t} />
        : <p className="life-empty">{t('lifeNotesEmpty')}</p>)}
    </section>
  );
}

export default LifeNotesSection;

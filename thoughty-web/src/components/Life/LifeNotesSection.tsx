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
const PERIOD_FREQUENCIES: readonly { readonly value: LifeMetric['frequency']; readonly labelKey: string }[] = [
  { value: 'day', labelKey: 'lifeFrequencyDay' },
  { value: 'week', labelKey: 'lifeFrequencyWeek' },
  { value: 'month', labelKey: 'lifeFrequencyMonth' },
  { value: 'quarter', labelKey: 'lifeFrequencyQuarter' },
  { value: 'year', labelKey: 'lifeFrequencyYear' },
];
const WHOLE_AREA_VALUE = '__area__';

interface LifeNotesSectionProps {
  readonly area: LifeArea;
  /** The area's metrics; notes are written about the tracked ones, or about a period of the area as a whole. */
  readonly metrics: readonly LifeMetric[];
  readonly language: Language;
  readonly onReport: (outcome: string | null, done: string) => void;
  readonly t: TranslationFunction;
}

/**
 * The area's notes on values and periods (ADR 0029 › Links and check-ins): journal entries written about one period of
 * a metric, or about a period of the area as a whole without tying it to one metric, each opening in the journal.
 */
function LifeNotesSection({ area, metrics, language, onReport, t }: LifeNotesSectionProps) {
  const links = useLifeEntryLinks();
  const notes = useLifeNoteActions();
  const tracked = metrics.filter((metric) => !metric.archived);
  const [writing, setWriting] = useState(false);
  const [target, setTarget] = useState('');
  const [areaFrequency, setAreaFrequency] = useState<LifeMetric['frequency']>('month');
  const [period, setPeriod] = useState('');
  const id = useId();
  const wholeArea = tracked.length === 0 || target === WHOLE_AREA_VALUE;
  const chosen = wholeArea ? undefined : (tracked.find((metric) => String(metric.id) === target) ?? tracked[0]);
  const frequency = chosen ? chosen.frequency : areaFrequency;
  const periods = Array.from(
    { length: RECENT_PERIODS[frequency] },
    (_, index) => shiftPeriod(frequency, periodOfDay(frequency, writersToday()), -index),
  );
  const chosenPeriod = periods.includes(period) ? period : periods[0] ?? '';
  const own = (links.data ?? []).filter((link) => link.areaId === area.id);

  const write = async (text: string) => {
    const outcome = chosen
      ? await notes.write(chosen, chosenPeriod, text, area.diaryId)
      : await notes.writeForArea(area.id, areaFrequency, chosenPeriod, text, area.diaryId);
    if (!outcome) {
      setWriting(false);
      const subject = chosen ? chosen.name : area.name;
      onReport(null, t('lifeNoteSaved', { value: `${subject} · ${lifePeriodText(frequency, chosenPeriod, language, t)}` }));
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
        {!writing && (
          <button type="button" className="life-button" onClick={() => setWriting(true)}>{t('lifeNoteWrite')}</button>
        )}
      </div>
      <p className="life-muted">{t('lifeNotesHelp')}</p>
      {writing && (
        <LifeNoteForm legend={t('lifeNoteWriteTitle')} onSave={write} onCancel={() => setWriting(false)} t={t}>
          <div className="life-form-grid">
            {tracked.length > 0 && (
              <label className="life-field" htmlFor={`${id}-metric`}>
                <span>{t('lifeMetric')}</span>
                <select
                  id={`${id}-metric`}
                  className="life-input"
                  value={chosen ? String(chosen.id) : WHOLE_AREA_VALUE}
                  onChange={(event) => setTarget(event.target.value)}
                >
                  {tracked.map((metric) => <option key={metric.id} value={metric.id}>{metric.name}</option>)}
                  <option value={WHOLE_AREA_VALUE}>{t('lifeNoteWholeArea')}</option>
                </select>
              </label>
            )}
            {!chosen && (
              <label className="life-field" htmlFor={`${id}-frequency`}>
                <span>{t('lifeNotePeriodKind')}</span>
                <select
                  id={`${id}-frequency`}
                  className="life-input"
                  value={areaFrequency}
                  onChange={(event) => setAreaFrequency(event.target.value as LifeMetric['frequency'])}
                >
                  {PERIOD_FREQUENCIES.map((each) => <option key={each.value} value={each.value}>{t(each.labelKey)}</option>)}
                </select>
              </label>
            )}
            <label className="life-field" htmlFor={`${id}-period`}>
              <span>{t('lifeNotePeriod')}</span>
              <select id={`${id}-period`} className="life-input" value={chosenPeriod} onChange={(event) => setPeriod(event.target.value)}>
                {periods.map((item) => <option key={item} value={item}>{lifePeriodText(frequency, item, language, t)}</option>)}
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

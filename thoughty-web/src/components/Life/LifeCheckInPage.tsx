import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import PageHeader from '../PageHeader/PageHeader';
import type { LifeEntryLink, LifeMetric } from '../../services/api';
import { getPathForView } from '../../types';
import { writersToday } from '../../utils/entryDate';
import { resolveLanguage } from '../../utils/language';
import { pluralPhrase } from '../../utils/pluralPhrase';
import { legendItems, lifeCellText, lifeWords, parseLifeCell, takesWords } from './lifeCells';
import { checkInKey, checkInPlan, lastPeriodValues, type CheckInField } from './lifeCheckIn';
import LifeCheckInField from './LifeCheckInField';
import LifeCheckInReflection from './LifeCheckInReflection';
import LifeCheckInReminderSection from './LifeCheckInReminderSection';
import { formatLifeDay } from './lifeDates';
import type { LifePageProps } from './LifeOverviewPage';
import { lifePeriodText } from './lifeStatsFormat';
import { lifeCellKey, lifeNumberFormat, type LifeCellValue } from './lifeValues';
import { useLifeCheckIn, useLifeCheckInSave, useLifeEntryLinks, useLifeNoteActions } from './useLifeLinks';
import './LifeCounters.css';
import './Life.css';
import './LifeLinks.css';
import { useWritersCalendar } from '../WritersCalendar/writersCalendarContext';

/** How each frequency's current period is introduced. */
const CURRENT_KEYS: Record<LifeMetric['frequency'], string> = {
  day: 'lifeCheckInToday',
  week: 'lifeCheckInThisWeek',
  month: 'lifeCheckInThisMonth',
  quarter: 'lifeCheckInThisQuarter',
  year: 'lifeCheckInThisYear',
};

/**
 * `/life/check-in` (ADR 0029 › Links and check-ins): every value due across the writer's tracked areas, filled in one place
 * from the keyboard. Each metric the check-in asks for shows its current period (today, this week, this month, this
 * quarter, this year) while that period is tracked (`periodInRange`), the period before it when that one was left
 * empty, and earlier periods still empty to back-fill (slice 8). Each value saves when left, and Enter goes to the next;
 * a note can be written about any of them, and last period's values copied as a starting point. It ends with an
 * optional reflection from the **Life check-in** template, then the reminder's setting.
 */
function LifeCheckInPage({ theme = 'dark', language: rawLanguage, t }: LifePageProps) {
  const language = resolveLanguage(rawLanguage);
  const navigate = useNavigate();
  // The writer's day and week (ADR 0030): the check-in asks again when either changes
  useWritersCalendar();
  const today = writersToday();
  const checkIn = useLifeCheckIn(today);
  const save = useLifeCheckInSave(today);
  const links = useLifeEntryLinks();
  const notes = useLifeNoteActions();
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const missingAtOpen = useRef<Set<string> | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const back = { label: t('lifeAllAreas'), onClick: () => navigate(getPathForView('life')) };
  const words = lifeWords(t);
  const format = lifeNumberFormat(language);

  const header = <PageHeader title={t('lifeCheckInTitle')} subtitle={t('lifeCheckInDay', { date: formatLifeDay(today, language) })} back={back} theme={theme} />;
  if (checkIn.isPending) return <div className={`life-page ${theme}`}>{header}<p className="life-muted" role="status">{t('lifeLoading')}</p></div>;
  if (checkIn.isError) {
    return (
      <div className={`life-page ${theme}`}>
        {header}
        <div className="life-error" role="alert">
          <p>{t('lifeLoadFailed')}</p>
          <button type="button" className="life-button" onClick={() => void checkIn.refetch()}>{t('lifeRetry')}</button>
        </div>
      </div>
    );
  }

  if (!missingAtOpen.current) {
    const opened = checkInPlan(checkIn.data, today);
    missingAtOpen.current = new Set([...opened.missing, ...opened.earlier].map(checkInKey));
  }
  const plan = checkInPlan(checkIn.data, today, missingAtOpen.current);
  const values = new Map(checkIn.data.values.map((value) => [lifeCellKey(value.metricId, value.period), value]));
  const fields = [...plan.missing, ...plan.current.flatMap((group) => group.fields)];
  const allFilled = fields.length > 0 && fields.every((field) => values.has(checkInKey(field)));
  const notesOf = (field: CheckInField) => (links.data ?? []).filter((link) => link.metricId === field.metric.id && link.period === field.period);
  const periodText = (field: CheckInField) => lifePeriodText(field.metric.frequency, field.period, language, t);
  const describe = (metric: LifeMetric) => [legendItems(metric, words, format).join(' · '), metric.helpText ?? ''].filter(Boolean).join(' — ');

  const saveField = async (field: CheckInField, text: string): Promise<string | null> => {
    const parsed = parseLifeCell(field.metric, text, words, format);
    if (parsed.kind === 'invalid') return t(parsed.problem.key, parsed.problem.params);
    if (parsed.kind === 'empty' && !values.has(checkInKey(field))) return null;
    let value: LifeCellValue | undefined;
    if (parsed.kind === 'value') value = parsed.value;
    else if (parsed.kind === 'notApplicable') value = { value: null, text: null, notApplicable: true };
    const outcome = await save(field.metric, field.period, value);
    if (outcome) return t(outcome);
    setStatus(t(value ? 'lifeValueSaved' : 'lifeValueCleared', { cell: `${field.metric.name}, ${periodText(field)}` }));
    return null;
  };

  const focusNext = (input: HTMLInputElement) => {
    const inputs = [...(listRef.current?.querySelectorAll<HTMLInputElement>('input.life-checkin-input') ?? [])];
    inputs[inputs.indexOf(input) + 1]?.focus();
  };

  const writeNote = async (field: CheckInField, text: string) => {
    const outcome = await notes.write(field.metric, field.period, text, field.area.diaryId);
    if (!outcome) setStatus(t('lifeNoteSaved', { value: `${field.metric.name} · ${periodText(field)}` }));
    return outcome;
  };

  const report = (outcome: string | null, done: string) => {
    setError(outcome ? t(outcome) : '');
    if (!outcome) setStatus(done);
  };

  /** Fills each empty field of a group with its previous period's value, as a starting point to change. */
  const copyLast = async (group: readonly CheckInField[]) => {
    const copies = lastPeriodValues(group, values);
    if (copies.length === 0) {
      setStatus(t('lifeCheckInNothingToCopy'));
      return;
    }
    for (const { field, value } of copies) {
      const outcome = await save(field.metric, field.period, { value: value.value, text: value.text, notApplicable: value.notApplicable });
      if (outcome) {
        report(outcome, '');
        return;
      }
    }
    report(null, pluralPhrase(t, 'lifeCheckInCopied', copies.length, language));
  };

  const unlink = async (link: LifeEntryLink) => {
    const outcome = await notes.unlink(link.id);
    setError(outcome ? t(outcome) : '');
    if (!outcome) setStatus(t('lifeNoteUnlinked'));
  };

  const renderField = (field: CheckInField, showPeriod: boolean) => (
    <li key={checkInKey(field)}>
      <LifeCheckInField
        field={field}
        periodText={periodText(field)}
        showPeriod={showPeriod}
        saved={lifeCellText(field.metric, values.get(checkInKey(field)), words, format)}
        legend={describe(field.metric)}
        takesWords={takesWords(field.metric)}
        notes={notesOf(field)}
        language={language}
        onSave={(text) => saveField(field, text)}
        onNext={focusNext}
        onWriteNote={(text) => writeNote(field, text)}
        onUnlink={(link) => void unlink(link)}
        t={t}
      />
    </li>
  );

  return (
    <div className={`life-page ${theme}`}>
      {header}
      <p className="sr-only" role="status" aria-live="polite">{status}</p>
      {error && <p className="life-error" role="alert">{error}</p>}
      <p className="life-muted">{t('lifeCheckInHelp')}</p>
      <div ref={listRef} className="life-checkin-sections">
        {fields.length === 0 && <p className="life-empty">{t('lifeCheckInNothing')}</p>}
        {allFilled && <p className="life-checkin-done" role="note">{t('lifeCheckInDone')}</p>}
        {plan.missing.length > 0 && (
          <section className="life-section" aria-labelledby="life-checkin-missing">
            <h2 id="life-checkin-missing" className="life-section-title">{t('lifeCheckInMissing')}</h2>
            <p className="life-muted">{t('lifeCheckInMissingHelp')}</p>
            <ul className="life-checkin-list">{plan.missing.map((field) => renderField(field, true))}</ul>
          </section>
        )}
        {plan.current.map((group) => {
          const titleId = `life-checkin-${group.frequency}`;
          const sample = group.fields[0];
          const title = t(CURRENT_KEYS[group.frequency], { period: sample ? periodText(sample) : group.period });
          return (
            <section key={group.frequency} className="life-section" aria-labelledby={titleId}>
              <div className="life-section-header">
                <h2 id={titleId} className="life-section-title">{title}</h2>
                {lastPeriodValues(group.fields, values).length > 0 && (
                  <button type="button" className="life-button life-button--small" aria-label={t('lifeCheckInCopyLabel', { period: title })} onClick={() => void copyLast(group.fields)}>
                    {t('lifeCheckInCopy')}
                  </button>
                )}
              </div>
              <ul className="life-checkin-list">{group.fields.map((field) => renderField(field, false))}</ul>
            </section>
          );
        })}
        {plan.earlier.length > 0 && (
          <details className="life-section life-checkin-earlier">
            <summary className="life-section-title">{pluralPhrase(t, 'lifeCheckInEarlier', plan.earlier.length, language)}</summary>
            <p className="life-muted">{t('lifeCheckInEarlierHelp')}</p>
            <ul className="life-checkin-list">{plan.earlier.map((field) => renderField(field, true))}</ul>
          </details>
        )}
      </div>
      <LifeCheckInReflection today={today} reflections={checkIn.data.reflections} language={language} onReport={report} t={t} />
      <LifeCheckInReminderSection language={language} t={t} />
    </div>
  );
}

export default LifeCheckInPage;

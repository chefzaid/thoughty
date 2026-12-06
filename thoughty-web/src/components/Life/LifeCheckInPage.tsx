import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import PageHeader from '../PageHeader/PageHeader';
import type { LifeEntryLink, LifeMetric } from '../../services/api';
import { getPathForView } from '../../types';
import { writersToday } from '../../utils/entryDate';
import { resolveLanguage } from '../../utils/language';
import { legendItems, lifeCellText, lifeWords, parseLifeCell, takesWords } from './lifeCells';
import { checkInKey, checkInPlan, type CheckInField } from './lifeCheckIn';
import LifeCheckInField from './LifeCheckInField';
import LifeCheckInReminderSection from './LifeCheckInReminderSection';
import { formatLifeDay } from './lifeDates';
import type { LifePageProps } from './LifeOverviewPage';
import { lifePeriodText } from './lifeStatsFormat';
import { lifeCellKey, lifeNumberFormat, type LifeCellValue } from './lifeValues';
import { useLifeCheckIn, useLifeCheckInSave, useLifeEntryLinks, useLifeNoteActions } from './useLifeLinks';
import './Life.css';
import './LifeLinks.css';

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
 * quarter, this year) while that period is tracked (`periodInRange`), and the period before it when that one was left
 * empty. Each value saves when left, and Enter goes to the next; a note can be written about any of them. The reminder's
 * setting is at the end.
 */
function LifeCheckInPage({ theme = 'dark', language: rawLanguage, t }: LifePageProps) {
  const language = resolveLanguage(rawLanguage);
  const navigate = useNavigate();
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

  missingAtOpen.current ??= new Set(checkInPlan(checkIn.data, today).missing.map(checkInKey));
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
          return (
            <section key={group.frequency} className="life-section" aria-labelledby={titleId}>
              <h2 id={titleId} className="life-section-title">
                {t(CURRENT_KEYS[group.frequency], { period: sample ? periodText(sample) : group.period })}
              </h2>
              <ul className="life-checkin-list">{group.fields.map((field) => renderField(field, false))}</ul>
            </section>
          );
        })}
      </div>
      <LifeCheckInReminderSection language={language} t={t} />
    </div>
  );
}

export default LifeCheckInPage;

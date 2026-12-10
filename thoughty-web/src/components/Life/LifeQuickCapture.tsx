import { useId, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';

import type { NoticeAction } from '../../hooks/useAppNotice';
import type { TranslationFunction } from '../../types';
import { getLifeAreaPath } from '../../types/navigation';
import { writersToday } from '../../utils/entryDate';
import { resolveLanguage } from '../../utils/language';
import { checkInKey, checkInPlan } from './lifeCheckIn';
import { legendItems, lifeWords, parseLifeCell } from './lifeCells';
import { lifePeriodText } from './lifeStatsFormat';
import { lifeNumberFormat, type LifeCellValue } from './lifeValues';
import { useLifeAreas, useLifeInputs } from './useLife';
import { useLifeCheckIn, useLifeCheckInSave } from './useLifeLinks';
import { useLifeLogActions } from './useLifeLogs';

export type LifeQuickCaptureMode = 'value' | 'item';

interface LifeQuickCaptureProps {
  readonly mode: LifeQuickCaptureMode;
  readonly isLight: boolean;
  /** The classes of the dialog's secondary buttons, so both forms look alike. */
  readonly secondaryButton: string;
  readonly onCancel: () => void;
  /** Closes quick capture and says what was saved, with a way to its area. */
  readonly onDone: (message: string, action: NoticeAction) => void;
  readonly language?: string;
  readonly t: TranslationFunction;
}

const SAVE_BUTTON = 'px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg font-medium transition-colors disabled:opacity-60 disabled:cursor-not-allowed';

/**
 * Quick capture's Life tracking forms (ADR 0029 › Check-ins): a **Value** for a metric's current period, from the
 * metrics the check-in asks for, read as the grids read it (`7:30`, `yes`, `4 | flu`); or a **Log item**, a title in
 * one of the tracked logs, done on the writer's day. Each saves through the same routes as the check-in and the log's
 * page, then quick capture closes and says so, with a link to the area.
 */
function LifeQuickCapture({ mode, isLight, secondaryButton, onCancel, onDone, language: rawLanguage, t }: LifeQuickCaptureProps) {
  const language = resolveLanguage(rawLanguage);
  const navigate = useNavigate();
  const id = useId();
  const today = writersToday();
  const checkIn = useLifeCheckIn(today);
  const saveValue = useLifeCheckInSave(today);
  const areas = useLifeAreas();
  const inputs = useLifeInputs();
  const [chosen, setChosen] = useState('');
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const tracked = (areas.data?.areas ?? []).filter((area) => !area.archived);
  const fields = checkIn.data ? checkInPlan(checkIn.data, today).current.flatMap((group) => group.fields) : [];
  const logs = (inputs.data?.logs ?? []).filter((log) => !log.archived && tracked.some((area) => area.id === log.areaId));
  const field = fields.find((each) => checkInKey(each) === chosen) ?? fields[0];
  const log = logs.find((each) => String(each.id) === chosen) ?? logs[0];
  const logActions = useLifeLogActions(log?.areaId ?? 0);
  const words = lifeWords(t);
  const format = lifeNumberFormat(language);
  const areaName = (areaId: number) => {
    const area = tracked.find((each) => each.id === areaId);
    return area ? [area.icon, area.name].filter(Boolean).join(' ') : '';
  };
  const areaLink = (areaId: number): NoticeAction => ({ label: t('lifeQuickOpenArea'), href: getLifeAreaPath(areaId), run: () => void navigate(getLifeAreaPath(areaId)) });
  const loading = mode === 'value' ? checkIn.isPending : inputs.isPending || areas.isPending;
  const failed = mode === 'value' ? checkIn.isError : inputs.isError || areas.isError;
  const choices = mode === 'value'
    ? tracked.map((area) => ({ area, options: fields.filter((each) => each.area.id === area.id).map((each) => ({ value: checkInKey(each), label: each.metric.name })) }))
    : tracked.map((area) => ({ area, options: logs.filter((each) => each.areaId === area.id).map((each) => ({ value: String(each.id), label: each.name })) }));

  const submitValue = async () => {
    if (!field) return;
    const parsed = parseLifeCell(field.metric, text, words, format);
    if (parsed.kind === 'invalid') return setError(t(parsed.problem.key, parsed.problem.params));
    if (parsed.kind === 'empty') return setError(t('lifeQuickValueRequired'));
    const value: LifeCellValue = parsed.kind === 'value' ? parsed.value : { value: null, text: null, notApplicable: true };
    const outcome = await saveValue(field.metric, field.period, value);
    if (outcome) return setError(t(outcome));
    const period = lifePeriodText(field.metric.frequency, field.period, language, t);
    onDone(t('lifeValueSaved', { cell: `${field.metric.name}, ${period}` }), areaLink(field.area.id));
  };

  const submitItem = async () => {
    if (!log) return;
    const title = text.trim();
    if (!title) return setError(t('lifeQuickItemRequired'));
    const outcome = await logActions.createItem(log.id, { title, occurredOn: today });
    if (outcome) return setError(t(outcome));
    onDone(t('lifeQuickItemSaved', { title, log: log.name }), areaLink(log.areaId));
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setError('');
    await (mode === 'value' ? submitValue() : submitItem());
    setSaving(false);
  };

  const labelClass = `block mb-1 text-sm font-medium ${isLight ? 'text-gray-700' : 'text-gray-200'}`;
  const fieldClass = `block w-full border rounded-lg px-3 py-2 focus:ring-1 focus:ring-blue-500 outline-none ${
    isLight ? 'bg-gray-50 border-gray-300 text-gray-900' : 'bg-gray-900 border-gray-600 text-gray-100'
  } ${error ? 'border-red-500' : ''}`;
  const hintClass = `mt-1 text-xs ${isLight ? 'text-gray-600' : 'text-gray-300'}`;
  if (loading) return <output className={hintClass}>{t('lifeLoading')}</output>;
  if (failed) return <p role="alert" className={`text-sm ${isLight ? 'text-red-700' : 'text-red-300'}`}>{t('lifeLoadFailed')}</p>;
  if (mode === 'value' ? !field : !log) return <p className={hintClass}>{t(mode === 'value' ? 'lifeQuickNoMetric' : 'lifeQuickNoLog')}</p>;
  const hint = field && mode === 'value'
    ? [t('lifeQuickValueFor', { period: lifePeriodText(field.metric.frequency, field.period, language, t) }), legendItems(field.metric, words, format).join(' · ')].filter(Boolean).join(' — ')
    : t('lifeQuickItemHint');

  return (
    <form noValidate onSubmit={(event) => void submit(event)}>
      <label htmlFor={`${id}-choice`} className={labelClass}>{t(mode === 'value' ? 'lifeQuickMetric' : 'lifeQuickLog')}</label>
      <select
        id={`${id}-choice`}
        className={`${fieldClass} mb-3`}
        value={mode === 'value' ? checkInKey(field!) : String(log!.id)}
        onChange={(event) => {
          setChosen(event.target.value);
          setError('');
        }}
      >
        {choices.filter((group) => group.options.length > 0).map((group) => (
          <optgroup key={group.area.id} label={areaName(group.area.id)}>
            {group.options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </optgroup>
        ))}
      </select>
      <label htmlFor={`${id}-text`} className={labelClass}>{t(mode === 'value' ? 'lifeQuickValue' : 'lifeQuickItemTitle')}</label>
      <input
        id={`${id}-text`}
        className={`privacy-text ${fieldClass}`}
        value={text}
        onChange={(event) => setText(event.target.value)}
        aria-invalid={error !== ''}
        aria-describedby={error ? `${id}-error ${id}-hint` : `${id}-hint`}
        autoComplete="off"
      />
      <p id={`${id}-hint`} className={hintClass}>{hint}</p>
      {error && <p id={`${id}-error`} role="alert" className={`mt-2 text-sm ${isLight ? 'text-red-700' : 'text-red-300'}`}>{error}</p>}
      <div className="mt-5 flex flex-wrap justify-end gap-3">
        <button type="button" onClick={onCancel} className={secondaryButton}>{t('cancel')}</button>
        <button type="submit" disabled={saving} className={SAVE_BUTTON}>{saving ? t('quickCaptureSaving') : t('save')}</button>
      </div>
    </form>
  );
}

export default LifeQuickCapture;

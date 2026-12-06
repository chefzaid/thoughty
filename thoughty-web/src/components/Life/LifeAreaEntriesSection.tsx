import { useId, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';

import { entryPermalinkPath } from '../../hooks/useAppQuickCapture';
import type { LifeArea } from '../../services/api';
import type { TranslationFunction } from '../../types';
import type { Language } from '../../utils/translations';
import { formatLifeDay } from './lifeDates';
import { parseAreaTags } from './lifeCheckIn';
import { useLifeAreaEntries, useLifeAreaLinkSave, useLifeDiaries } from './useLifeLinks';
import './LifeLinks.css';

/** How many entries show at first, how many more each time, and the most the API sends. */
const FIRST_ENTRIES = 10;
const MAX_ENTRIES = 50;
/** The API's limits on an area's tags. */
const TAG_LIMIT = 10;
const TAG_MAX_LENGTH = 50;

interface LifeAreaEntriesSectionProps {
  readonly area: LifeArea;
  readonly language: Language;
  readonly onReport: (outcome: string | null, done: string) => void;
  readonly t: TranslationFunction;
}

/**
 * The entries an area shows next to its metrics (ADR 0029 › Links and check-ins): the writer's latest entries in the
 * diary and with the tags the area is linked to, each opening in the journal, and the choice of that diary and those tags.
 */
function LifeAreaEntriesSection({ area, language, onReport, t }: LifeAreaEntriesSectionProps) {
  const linked = area.diaryId !== null || area.tags.length > 0;
  const [limit, setLimit] = useState(FIRST_ENTRIES);
  const [editing, setEditing] = useState(false);
  const [diaryId, setDiaryId] = useState(area.diaryId === null ? '' : String(area.diaryId));
  const [tags, setTags] = useState(area.tags.join(', '));
  const [problem, setProblem] = useState('');
  const [saving, setSaving] = useState(false);
  const entries = useLifeAreaEntries(area.id, limit, linked);
  const diaries = useLifeDiaries();
  const saveLinks = useLifeAreaLinkSave();
  const id = useId();
  const diary = diaries.data?.find((item) => item.id === area.diaryId);
  const sources = [
    ...(diary ? [`${diary.icon ?? '📓'} ${diary.name}`] : []),
    ...area.tags.map((tag) => `#${tag}`),
  ].join(', ');

  const open = () => {
    setDiaryId(area.diaryId === null ? '' : String(area.diaryId));
    setTags(area.tags.join(', '));
    setProblem('');
    setEditing(true);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const parsed = parseAreaTags(tags);
    if (parsed.length > TAG_LIMIT || parsed.some((tag) => tag.length > TAG_MAX_LENGTH)) {
      setProblem(t('lifeAreaTagsInvalid', { count: TAG_LIMIT, length: TAG_MAX_LENGTH }));
      return;
    }
    setSaving(true);
    const outcome = await saveLinks(area.id, { diaryId: diaryId ? Number(diaryId) : null, tags: parsed });
    setSaving(false);
    if (outcome) {
      setProblem(t(outcome));
      return;
    }
    setEditing(false);
    onReport(null, t('lifeAreaEntriesSaved'));
  };

  return (
    <section className="life-section" aria-labelledby={`${id}-title`}>
      <div className="life-section-header">
        <h2 id={`${id}-title`} className="life-section-title">{t('lifeAreaEntries')}</h2>
        {!editing && <button type="button" className="life-button" onClick={open}>{t('lifeAreaEntriesChoose')}</button>}
      </div>
      <p className="life-muted">{linked ? t('lifeAreaEntriesFrom', { sources: sources || t('lifeAreaEntriesDiaryGone') }) : t('lifeAreaEntriesNone')}</p>
      {editing && (
        <form className="life-form" onSubmit={(event) => void submit(event)} noValidate>
          <fieldset disabled={saving}>
            <legend className="life-form-title">{t('lifeAreaEntriesChooseTitle', { name: area.name })}</legend>
            <div className="life-form-grid">
              <label className="life-field" htmlFor={`${id}-diary`}>
                <span>{t('lifeAreaDiary')}</span>
                <select id={`${id}-diary`} className="life-input" value={diaryId} onChange={(event) => setDiaryId(event.target.value)}>
                  <option value="">{t('lifeAreaNoDiary')}</option>
                  {(diaries.data ?? []).map((item) => <option key={item.id} value={item.id}>{item.icon ?? '📓'} {item.name}</option>)}
                </select>
              </label>
              <label className="life-field life-field--wide" htmlFor={`${id}-tags`}>
                <span>{t('lifeAreaTags')}</span>
                <input
                  id={`${id}-tags`}
                  type="text"
                  className="life-input"
                  value={tags}
                  placeholder={t('lifeAreaTagsPlaceholder')}
                  onChange={(event) => setTags(event.target.value)}
                  aria-describedby={`${id}-tags-hint${problem ? ` ${id}-error` : ''}`}
                  aria-invalid={problem ? true : undefined}
                />
              </label>
            </div>
            <p id={`${id}-tags-hint`} className="life-muted">{t('lifeAreaTagsHint')}</p>
            {problem && <p id={`${id}-error`} className="life-error" role="alert">{problem}</p>}
            <div className="life-form-actions">
              <button type="submit" className="life-button life-button--primary">{t('save')}</button>
              <button type="button" className="life-button" onClick={() => setEditing(false)}>{t('cancel')}</button>
            </div>
          </fieldset>
        </form>
      )}
      {linked && entries.isError && <p className="life-error" role="alert">{t('lifeAreaEntriesFailed')}</p>}
      {linked && entries.data && (entries.data.entries.length === 0 ? <p className="life-empty">{t('lifeAreaEntriesEmpty')}</p> : (
        <ul className="life-entry-list">
          {entries.data.entries.map((entry) => (
            <li key={entry.id} className="life-entry">
              <Link to={entryPermalinkPath(entry.id)} className="life-entry-title">
                <span className="privacy-text">{entry.title || formatLifeDay(entry.date, language)}</span>
              </Link>
              <span className="life-muted">{formatLifeDay(entry.date, language)}{entry.tags.length > 0 ? ` · ${entry.tags.map((tag) => `#${tag}`).join(' ')}` : ''}</span>
              {entry.excerpt && <p className="life-entry-excerpt privacy-text">{entry.excerpt}</p>}
            </li>
          ))}
        </ul>
      ))}
      {linked && entries.data?.hasMore && limit < MAX_ENTRIES && (
        <button type="button" className="life-button" onClick={() => setLimit((count) => Math.min(MAX_ENTRIES, count + FIRST_ENTRIES))}>
          {t('lifeAreaEntriesMore')}
        </button>
      )}
    </section>
  );
}

export default LifeAreaEntriesSection;

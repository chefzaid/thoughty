import { useState } from 'react';

import { useQuietMode } from '../QuietMode/quietMode';
import type { TranslationFunction } from '../../types';
import { pluralPhrase } from '../../utils/pluralPhrase';
import type { Language } from '../../utils/translations';
import LifeLogForm from './LifeLogForm';
import LifeLogPanel from './LifeLogPanel';
import LifeReadyLogPicker from './LifeReadyLogPicker';
import { useLifeLogActions, useLifeLogs } from './useLifeLogs';
import './LifeGrids.css';
import './LifeLogs.css';

interface LifeLogsSectionProps {
  readonly areaId: number;
  /** The area's diary, where an entry about an item goes; null for the default diary. */
  readonly diaryId: number | null;
  readonly language: Language;
  /** Says what was done, or why it was not (a translation key). */
  readonly onReport: (outcome: string | null, done: string) => void;
  readonly theme: 'light' | 'dark';
  readonly t: TranslationFunction;
}

/**
 * An area's logs (ADR 0029 › Logs): events and things kept with fields of the writer's own, such as trips, books or
 * purchases. One log is open at a time, picked from the list; a new one starts with a name and gets its fields after.
 * Quiet mode leaves out how many items each holds.
 */
function LifeLogsSection({ areaId, diaryId, language, onReport, theme, t }: LifeLogsSectionProps) {
  const logs = useLifeLogs(areaId);
  const actions = useLifeLogActions(areaId);
  const quiet = useQuietMode();
  const [adding, setAdding] = useState(false);
  const [chosen, setChosen] = useState<number | null>(null);
  const list = logs.data?.logs ?? [];
  const open = list.find((log) => log.id === chosen) ?? list.find((log) => !log.archived) ?? list[0] ?? null;
  const isFull = logs.data !== undefined && list.length >= logs.data.limits.logs;

  if (logs.isError) return <p className="life-error" role="alert">{t('lifeLoadFailed')}</p>;
  if (!logs.data) return null;
  return (
    <section className="life-section" aria-labelledby="life-logs-title">
      <div className="life-section-header">
        <h2 id="life-logs-title" className="life-section-title">{t('lifeLogs')}</h2>
        {!adding && !isFull && (
          <button type="button" className="life-button" onClick={() => setAdding(true)}>
            <span className="codicon codicon-add" aria-hidden="true" /> {t('lifeLogAddTitle')}
          </button>
        )}
      </div>
      <p className="life-muted">{t('lifeLogsHelp')}</p>
      {isFull && <p className="life-muted">{t('lifeLogLimit', { limit: logs.data.limits.logs })}</p>}
      {adding && (
        <LifeReadyLogPicker
          areaId={areaId}
          language={language}
          onAdded={(outcome) => {
            if ('error' in outcome) return onReport(outcome.error, '');
            if ('kept' in outcome) return onReport(null, t('lifeReadyLogKept', { name: outcome.kept }));
            setAdding(false);
            setChosen(outcome.logId);
            return onReport(null, t('lifeLogAdded', { name: outcome.name }));
          }}
          t={t}
        />
      )}
      {adding && (
        <LifeLogForm
          onSubmit={async (draft) => {
            const created = await actions.createLog(draft);
            if ('error' in created) return t(created.error);
            setAdding(false);
            setChosen(created.id);
            onReport(null, t('lifeLogAdded', { name: draft.name }));
            return null;
          }}
          onCancel={() => setAdding(false)}
          t={t}
        />
      )}
      {list.length === 0 && !adding && <p className="life-empty">{t('lifeLogsEmpty')}</p>}
      {list.length > 0 && (
        <ul className="life-log-picker" aria-label={t('lifeLogs')}>
          {list.map((log) => (
            <li key={log.id}>
              <button type="button" className="life-button" aria-pressed={log.id === open?.id} onClick={() => setChosen(log.id)}>
                <span aria-hidden="true">{log.icon || '🗂️'}</span> {log.name}
                {!quiet && <span className="life-log-count"> · {pluralPhrase(t, 'lifeLogItemCount', log.itemCount, language)}</span>}
                {log.archived && <span className="life-log-count"> · {t('lifeLogArchivedTag')}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
      {open && (
        <LifeLogPanel
          key={open.id}
          log={open}
          diaryId={diaryId}
          fieldLimit={logs.data.limits.fields}
          actions={actions}
          language={language}
          onReport={onReport}
          onDeleted={() => setChosen(null)}
          theme={theme}
          t={t}
        />
      )}
    </section>
  );
}

export default LifeLogsSection;

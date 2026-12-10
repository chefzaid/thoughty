import { useId, useState } from 'react';

import type { TranslationFunction } from '../../types';
import type { Language } from '../../utils/translations';
import { useLifeTemplateActions, useLifeTemplates } from './useLife';

interface LifeReadyLogPickerProps {
  readonly areaId: number;
  readonly language: Language;
  /** Says a log was added (with its id) or already there, or why it could not be added (a translation key). */
  readonly onAdded: (outcome: { logId: number; name: string } | { kept: string } | { error: string }) => void;
  readonly t: TranslationFunction;
}

/**
 * Adding a ready-made log (ADR 0029 › Setup templates) to an area, with its fields, without a template: trips, books,
 * films, workout sessions, events, appointments… in the writer's language. One of that name already in the area is kept.
 */
function LifeReadyLogPicker({ areaId, language, onAdded, t }: LifeReadyLogPickerProps) {
  const id = useId();
  const catalog = useLifeTemplates(language);
  const actions = useLifeTemplateActions();
  const [chosen, setChosen] = useState('');
  const [busy, setBusy] = useState(false);
  const logs = catalog.data?.readyLogs ?? [];
  if (logs.length === 0) return null;
  const log = logs.find((each) => each.key === chosen) ?? logs[0]!;

  const add = async () => {
    setBusy(true);
    const result = await actions.addReadyLog(areaId, log.key, language);
    setBusy(false);
    if ('error' in result) onAdded({ error: result.error ?? 'lifeSaveFailed' });
    else if (result.data.logIds[0] === undefined) onAdded({ kept: log.name });
    else onAdded({ logId: result.data.logIds[0], name: log.name });
  };

  return (
    <div className="life-scores-controls life-ready-logs">
      <div className="life-scores-pick">
        <label htmlFor={`${id}-log`}>{t('lifeReadyLog')}</label>
        <select id={`${id}-log`} className="life-input" value={log.key} onChange={(event) => setChosen(event.target.value)}>
          {logs.map((each) => <option key={each.key} value={each.key}>{[each.icon, each.name].filter(Boolean).join(' ')}</option>)}
        </select>
      </div>
      <button type="button" className="life-button" disabled={busy} onClick={() => void add()}>
        <span className="codicon codicon-add" aria-hidden="true" /> {t('lifeReadyLogAdd')}
      </button>
      <p className="life-muted">{t('lifeReadyLogHint', { fields: log.fields.map((field) => field.name).join(', ') || '—' })}</p>
    </div>
  );
}

export default LifeReadyLogPicker;

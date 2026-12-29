import { useId, useState, type ChangeEvent } from 'react';

import { useAuthenticatedService } from '../../hooks/useAuthenticatedService';
import { createLifeService, type LifeArea, type LifeTemplateApplied, type LifeTemplateFile } from '../../services/api';
import type { TranslationFunction } from '../../types';
import { downloadBlob } from '../../utils/downloadFile';
import { useLifeInputs, useLifeTemplateActions } from './useLife';

const EVERYTHING = 'all';
/** A template file is a small JSON document: anything larger is not one. */
const TEMPLATE_FILE_MAX_BYTES = 1024 * 1024;

interface LifeTemplateFilesProps {
  /** The writer's areas, in their order. */
  readonly areas: readonly LifeArea[];
  /** Goes on once a file is imported, with what it added to take back. */
  readonly onImported: (applied: LifeTemplateApplied) => void;
  readonly t: TranslationFunction;
}

/** A file's name from the chosen area's or log's name in plain letters, or the whole setup's. */
function templateFilename(label: string | undefined): string {
  const name = label?.normalize('NFKD').replaceAll(/[̀-ͯ]/g, '').toLowerCase().replaceAll(/[^a-z0-9]+/g, ' ').trim().replaceAll(' ', '-');
  return `thoughty-template-${name || 'life-tracking'}.json`;
}

/** The text a chosen file holds, as a template file when it says it is one; null otherwise. */
function readTemplateFile(text: string): LifeTemplateFile | null {
  try {
    const parsed = JSON.parse(text) as Partial<LifeTemplateFile> | null;
    return parsed?.format === 'thoughty-life-template' && Array.isArray(parsed.areas) ? (parsed as LifeTemplateFile) : null;
  } catch {
    return null;
  }
}

/**
 * **Template files** on `/life/setup` (ADR 0029 › Setup templates): an area, a single log on its own, or every tracked
 * area saved as a file of its sub-areas, metrics and logs by name, without any value or item, to share; and such a file
 * applied as a template is, merged by name, the overview then offering to take it back.
 */
function LifeTemplateFiles({ areas, onImported, t }: LifeTemplateFilesProps) {
  const id = useId();
  const service = useAuthenticatedService(createLifeService);
  const inputs = useLifeInputs();
  const actions = useLifeTemplateActions();
  const [scope, setScope] = useState(EVERYTHING);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const logs = inputs.data?.logs ?? [];
  const areaName = (areaId: number) => areas.find((each) => each.id === areaId)?.name ?? '';

  const download = async () => {
    setBusy(true);
    setError('');
    setStatus('');
    const log = scope.startsWith('log:') ? logs.find((each) => `log:${each.id}` === scope) : undefined;
    const area = scope.startsWith('area:') ? areas.find((each) => `area:${each.id}` === scope) : undefined;
    const result = log
      ? await service.templateFile(null, log.id)
      : await service.templateFile(area ? area.id : null);
    setBusy(false);
    if (!result.data) {
      setError(t(result.error ?? 'lifeTemplateFileFailed'));
      return;
    }
    downloadBlob(
      new Blob([`${JSON.stringify(result.data, null, 2)}\n`], { type: 'application/json' }),
      templateFilename(log?.name ?? area?.name),
    );
    setStatus(t('lifeTemplateFileDownloaded'));
  };

  const importChosen = async (event: ChangeEvent<HTMLInputElement>) => {
    const chosen = event.target.files?.[0];
    event.target.value = '';
    if (!chosen) return;
    setError('');
    setStatus('');
    const file = chosen.size <= TEMPLATE_FILE_MAX_BYTES ? readTemplateFile(await chosen.text()) : null;
    if (!file) {
      setError(t('lifeTemplateFileInvalid'));
      return;
    }
    setBusy(true);
    const result = await actions.importFile(file);
    setBusy(false);
    if ('error' in result) setError(t(result.error ?? 'lifeTemplateFileImportFailed'));
    else onImported(result.data);
  };

  return (
    <section className="life-section" aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`} className="life-section-title">{t('lifeTemplateFilesTitle')}</h2>
      <p className="life-muted">{t('lifeTemplateFilesHint')}</p>
      {areas.length > 0 && (
        <div className="life-scores-controls">
          <div className="life-scores-pick">
            <label htmlFor={`${id}-scope`}>{t('lifeTemplateFileOf')}</label>
            <select id={`${id}-scope`} className="life-input" value={scope} onChange={(event) => setScope(event.target.value)}>
              <option value={EVERYTHING}>{t('lifeTemplateFileEverything')}</option>
              <optgroup label={t('lifeAreas')}>
                {areas.map((area) => <option key={area.id} value={`area:${area.id}`}>{[area.icon, area.name].filter(Boolean).join(' ')}</option>)}
              </optgroup>
              {logs.length > 0 && (
                <optgroup label={t('lifeLogs')}>
                  {logs.map((log) => (
                    <option key={log.id} value={`log:${log.id}`}>
                      {[areaName(log.areaId), [log.icon, log.name].filter(Boolean).join(' ')].filter(Boolean).join(' › ')}
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
          </div>
          <button type="button" className="life-button" disabled={busy} onClick={() => void download()}>
            <span className="codicon codicon-cloud-download" aria-hidden="true" /> {t('lifeTemplateFileDownload')}
          </button>
        </div>
      )}
      <div className="life-scores-pick">
        <label htmlFor={`${id}-file`}>{t('lifeTemplateFileImport')}</label>
        <input id={`${id}-file`} type="file" accept=".json,application/json" className="life-input" disabled={busy} onChange={(event) => void importChosen(event)} />
      </div>
      {error && <p className="life-error" role="alert">{error}</p>}
      <output className="life-muted" aria-live="polite">{busy ? t('lifeLoading') : status}</output>
    </section>
  );
}

export default LifeTemplateFiles;

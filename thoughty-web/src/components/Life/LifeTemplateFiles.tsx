import { useId, useState, type ChangeEvent } from 'react';

import { useAuthenticatedService } from '../../hooks/useAuthenticatedService';
import { createLifeService, type LifeArea, type LifeTemplateApplied, type LifeTemplateFile } from '../../services/api';
import type { TranslationFunction } from '../../types';
import { downloadBlob } from '../../utils/downloadFile';
import { useLifeTemplateActions } from './useLife';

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

/** A file's name from the area's name in plain letters, or the whole setup's. */
function templateFilename(area: LifeArea | undefined): string {
  const name = area?.name.normalize('NFKD').replaceAll(/[̀-ͯ]/g, '').toLowerCase().replaceAll(/[^a-z0-9]+/g, ' ').trim().replaceAll(' ', '-');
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
 * **Template files** on `/life/setup` (ADR 0029 › Setup templates): an area of the writer's, or every tracked one, saved
 * as a file of its sub-areas, metrics and logs by name, without any value or item, to share; and such a file applied as
 * a template is, merged by name, the overview then offering to take it back.
 */
function LifeTemplateFiles({ areas, onImported, t }: LifeTemplateFilesProps) {
  const id = useId();
  const service = useAuthenticatedService(createLifeService);
  const actions = useLifeTemplateActions();
  const [scope, setScope] = useState(EVERYTHING);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');

  const download = async () => {
    setBusy(true);
    setError('');
    setStatus('');
    const area = areas.find((each) => String(each.id) === scope);
    const result = await service.templateFile(area ? area.id : null);
    setBusy(false);
    if (!result.data) {
      setError(t(result.error ?? 'lifeTemplateFileFailed'));
      return;
    }
    downloadBlob(new Blob([`${JSON.stringify(result.data, null, 2)}\n`], { type: 'application/json' }), templateFilename(area));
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
              {areas.map((area) => <option key={area.id} value={String(area.id)}>{[area.icon, area.name].filter(Boolean).join(' ')}</option>)}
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

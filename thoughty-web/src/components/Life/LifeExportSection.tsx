import { useEffect, useId, useMemo, useState } from 'react';

import type { LifeArea } from '../../services/api';
import type { TranslationFunction } from '../../types';
import { downloadBlob } from '../../utils/downloadFile';
import { writersToday } from '../../utils/entryDate';
import type { Language } from '../../utils/translations';
import { XLSX_MIME_TYPE } from '../../utils/xlsxWriter';
import { lifeWords } from './lifeCells';
import { lifeExportFilename, lifeExportJson, lifeExportXlsx, lifeItemsCsv, lifeValuesCsv } from './lifeExport';
import { lifeNumberFormat } from './lifeValues';
import { useLifeExport } from './useLifeExport';

type ExportKind = 'values' | 'items' | 'xlsx' | 'json';
const EXPORT_KINDS: readonly ExportKind[] = ['values', 'items', 'xlsx', 'json'];
const EVERYTHING = 'all';

interface LifeExportSectionProps {
  /** The writer's areas, archived ones included, in their order. */
  readonly areas: readonly LifeArea[];
  readonly language: Language;
  readonly t: TranslationFunction;
}

/**
 * **Export** on Life tracking's overview: everything or one area as its values in a CSV the spreadsheet import reads
 * back, its log items in a CSV, or all of it with its definitions in JSON. The files are made in the browser once the
 * values and items are read; nothing is sent anywhere.
 */
function LifeExportSection({ areas, language, t }: LifeExportSectionProps) {
  const id = useId();
  const [scope, setScope] = useState(EVERYTHING);
  const [request, setRequest] = useState<ExportKind | null>(null);
  const [status, setStatus] = useState('');
  const chosen = useMemo(() => (scope === EVERYTHING ? areas : areas.filter((area) => String(area.id) === scope)), [areas, scope]);
  const exported = useLifeExport(chosen, request !== null);

  useEffect(() => {
    if (request === null) return;
    if (exported.failed) {
      setStatus(t('lifeExportFailed'));
      setRequest(null);
      return;
    }
    if (!exported.data) return;
    const today = writersToday();
    const area = scope === EVERYTHING ? null : chosen[0] ?? null;
    const formatting = { words: lifeWords(t), format: lifeNumberFormat(language), language, t };
    if (request === 'json') {
      downloadBlob(new Blob([lifeExportJson(exported.data, new Date().toISOString())], { type: 'application/json' }), lifeExportFilename(area, today, 'json', null));
    } else if (request === 'xlsx') {
      const workbook = lifeExportXlsx(exported.data, formatting);
      downloadBlob(new Blob([workbook as BlobPart], { type: XLSX_MIME_TYPE }), lifeExportFilename(area, today, 'xlsx', null));
    } else {
      const csv = request === 'values' ? lifeValuesCsv(exported.data, formatting) : lifeItemsCsv(exported.data, formatting);
      // A byte order mark, so spreadsheets read the accents right
      downloadBlob(new Blob(['﻿', csv], { type: 'text/csv;charset=utf-8' }), lifeExportFilename(area, today, 'csv', request));
    }
    setStatus(t('lifeExportDone'));
    setRequest(null);
  }, [chosen, exported.data, exported.failed, language, request, scope, t]);

  return (
    <section className="life-section" aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`} className="life-section-title">{t('lifeExportTitle')}</h2>
      <p className="life-muted">{t('lifeExportHint')}</p>
      <div className="life-scores-controls">
        <div className="life-scores-pick">
          <label htmlFor={`${id}-scope`}>{t('lifeExportScope')}</label>
          <select id={`${id}-scope`} className="life-input" value={scope} onChange={(event) => setScope(event.target.value)}>
            <option value={EVERYTHING}>{t('lifeExportEverything')}</option>
            {areas.map((area) => <option key={area.id} value={String(area.id)}>{[area.icon, area.name].filter(Boolean).join(' ')}</option>)}
          </select>
        </div>
      </div>
      <div className="life-chart-actions">
        {EXPORT_KINDS.map((kind) => (
          <button
            key={kind}
            type="button"
            className="life-button"
            disabled={request !== null}
            onClick={() => {
              setStatus('');
              setRequest(kind);
            }}
          >
            <span className="codicon codicon-cloud-download" aria-hidden="true" /> {t(`lifeExport_${kind}`)}
          </button>
        ))}
      </div>
      <output className="life-muted" aria-live="polite">{request !== null ? t('lifeExportPreparing') : status}</output>
    </section>
  );
}

export default LifeExportSection;

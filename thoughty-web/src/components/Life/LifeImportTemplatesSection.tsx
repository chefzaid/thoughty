import { useId, useState } from 'react';

import type { TranslationFunction } from '../../types';
import { downloadBlob } from '../../utils/downloadFile';
import type { Language } from '../../utils/translations';
import {
  LIFE_IMPORT_TEMPLATE_KEYS,
  lifeImportTemplateCsv,
  lifeImportTemplateFilename,
  type LifeImportTemplateKey,
} from './lifeImportTemplates';

interface LifeImportTemplatesSectionProps {
  readonly language: Language;
  readonly t: TranslationFunction;
}

/**
 * Starter CSV templates on `/life/import`: finances, subscriptions, health logs and mood tracking, built in the
 * browser with a UTF-8 BOM and metric names matching the setup templates so they import back cleanly.
 */
function LifeImportTemplatesSection({ language, t }: LifeImportTemplatesSectionProps) {
  const id = useId();
  const [status, setStatus] = useState('');

  const download = (key: LifeImportTemplateKey) => {
    const csv = lifeImportTemplateCsv(key, language);
    const filename = lifeImportTemplateFilename(key);
    downloadBlob(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }), filename);
    setStatus(t('lifeImportTemplateDownloaded', { name: filename }));
  };

  return (
    <section className="life-section" aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`} className="life-section-title">{t('lifeImportTemplatesTitle')}</h2>
      <p className="life-muted">{t('lifeImportTemplatesHelp')}</p>
      <div className="life-chart-actions">
        {LIFE_IMPORT_TEMPLATE_KEYS.map((key) => (
          <button key={key} type="button" className="life-button" onClick={() => download(key)}>
            <span className="codicon codicon-cloud-download" aria-hidden="true" /> {t(`lifeImportTemplate_${key}`)}
          </button>
        ))}
      </div>
      <output className="life-muted" aria-live="polite">{status}</output>
    </section>
  );
}

export default LifeImportTemplatesSection;

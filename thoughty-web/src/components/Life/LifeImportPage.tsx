import { useId } from 'react';
import { useNavigate } from 'react-router-dom';

import PageHeader from '../PageHeader/PageHeader';
import { getPathForView } from '../../types';
import { resolveLanguage } from '../../utils/language';
import { useWritersCalendar } from '../WritersCalendar/writersCalendarContext';
import LifeImportApply from './LifeImportApply';
import { LIFE_IMPORT_MAX_MB } from './lifeImportFile';
import LifeImportMapping from './LifeImportMapping';
import LifeImportShape from './LifeImportShape';
import LifeImportTemplatesSection from './LifeImportTemplatesSection';
import type { LifePageProps } from './LifeOverviewPage';
import { useLifeImport } from './useLifeImport';
import './Life.css';
import './LifeImport.css';

/** What a file chooser offers: CSV, tab-separated and Excel files. */
const ACCEPTED = '.csv,.tsv,.txt,.xlsx,text/csv,text/tab-separated-values,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

/**
 * `/life/import` (ADR 0029 › Bringing history in): years of history brought in from a spreadsheet. The file is read in
 * the browser (CSV or Excel); its sheet is read as year × month grids, a row per date, or a value per row; each grid,
 * column or name goes into one of the writer's metrics; what it would do is said before anything is recorded, with what
 * is refused and why; and the import can be taken back.
 */
function LifeImportPage({ theme = 'dark', language: rawLanguage, t }: LifePageProps) {
  const language = resolveLanguage(rawLanguage);
  const navigate = useNavigate();
  // Weekly periods follow the writer's week start (ADR 0030)
  useWritersCalendar();
  const state = useLifeImport(language, t);
  const fileId = useId();

  return (
    <div className={`life-page ${theme}`}>
      <PageHeader
        title={t('lifeImportTitle')}
        subtitle={t('lifeImportSubtitle')}
        back={{ label: t('lifeAllAreas'), onClick: () => navigate(getPathForView('life')) }}
        theme={theme}
      />
      {state.loading && <p className="life-muted" role="status">{t('lifeLoading')}</p>}
      {state.failed && (
        <div className="life-error" role="alert">
          <p>{t('lifeLoadFailed')}</p>
          <button type="button" className="life-button" onClick={state.retry}>{t('lifeRetry')}</button>
        </div>
      )}
      {!state.loading && !state.failed && (
        <>
          <section className="life-section" aria-labelledby="life-import-file-title">
            <h2 id="life-import-file-title" className="life-section-title">{t('lifeImportFileTitle')}</h2>
            <p className="life-muted">{t('lifeImportFileHelp', { mb: LIFE_IMPORT_MAX_MB })}</p>
            <label className="life-field" htmlFor={fileId}>
              <span>{t('lifeImportFileLabel')}</span>
              <input id={fileId} type="file" className="life-import-file" accept={ACCEPTED} onChange={(event) => void state.chooseFile(event.target.files?.[0])} />
            </label>
            {state.problem && <p className="life-error" role="alert">{state.problem}</p>}
            <p className="life-muted" role="status">{state.file ? t('lifeImportFileRead', { name: state.file.name }) : ''}</p>
          </section>
          <LifeImportTemplatesSection language={language} t={t} />
          {state.sheet && (
            <>
              <LifeImportShape state={state} t={t} />
              <LifeImportMapping state={state} language={language} t={t} />
              <LifeImportApply state={state} language={language} t={t} />
            </>
          )}
        </>
      )}
    </div>
  );
}

export default LifeImportPage;

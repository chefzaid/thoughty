import { useNavigate } from 'react-router-dom';

import PageHeader from '../PageHeader/PageHeader';
import type { LifeTemplateApplied } from '../../services/api';
import { getPathForView } from '../../types';
import { resolveLanguage } from '../../utils/language';
import LifeSetup from './LifeSetup';
import LifeTemplateFiles from './LifeTemplateFiles';
import type { LifePageProps } from './LifeOverviewPage';
import { useLifeAreas } from './useLife';
import './Life.css';

/** What `/life` is handed once a template is applied from `/life/setup`, to say what it added and offer to undo it. */
export interface LifeSetupLocationState {
  readonly lifeApplied: LifeTemplateApplied;
}

/**
 * `/life/setup`: adding a template's areas and metrics to Life tracking at any time, merged by name with what the writer
 * has; once applied, the overview says what was added. The first-run onboarding can open it to start Life tracking.
 */
function LifeSetupPage({ theme = 'dark', language: rawLanguage, t }: LifePageProps) {
  const language = resolveLanguage(rawLanguage);
  const navigate = useNavigate();
  const areas = useLifeAreas();
  const overview = getPathForView('life');

  return (
    <div className={`life-page ${theme}`}>
      <PageHeader
        title={t('lifeSetupAddTitle')}
        subtitle={t('lifeSetupAddIntro')}
        back={{ label: t('lifeAllAreas'), onClick: () => navigate(overview) }}
        theme={theme}
      />
      {areas.isPending && <p className="life-muted" role="status">{t('lifeLoading')}</p>}
      {areas.isError && (
        <div className="life-error" role="alert">
          <p>{t('lifeLoadFailed')}</p>
          <button type="button" className="life-button" onClick={() => void areas.refetch()}>{t('lifeRetry')}</button>
        </div>
      )}
      {areas.isSuccess && (
        <LifeSetup
          language={language}
          ownedAreaNames={areas.data.areas.map((area) => area.name)}
          onApplied={(applied) => navigate(overview, { state: { lifeApplied: applied } satisfies LifeSetupLocationState })}
          onCancel={() => navigate(overview)}
          t={t}
        />
      )}
      {areas.isSuccess && (
        <LifeTemplateFiles
          areas={areas.data.areas}
          onImported={(applied) => navigate(overview, { state: { lifeApplied: applied } satisfies LifeSetupLocationState })}
          t={t}
        />
      )}
    </div>
  );
}

export default LifeSetupPage;

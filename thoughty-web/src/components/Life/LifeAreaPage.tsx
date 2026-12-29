import { useState, type CSSProperties } from 'react';
import { useNavigate } from 'react-router-dom';

import { useLifeEraList } from '../LifeEras/useLifeEras';
import PageHeader from '../PageHeader/PageHeader';
import type { LifeMetricChanges } from '../../services/api';
import { getPathForView } from '../../types';
import { resolveLanguage } from '../../utils/language';
import { datesText } from './lifeDates';
import { useLifeAreaValues } from './useLifeAreaValues';
import { useLifeChartContext } from './useLifeChartContext';
import LifeAreaEntriesSection from './LifeAreaEntriesSection';
import LifeLogsSection from './LifeLogsSection';
import LifeMetricList from './LifeMetricList';
import LifeScoresSection from './LifeScoresSection';
import LifeAreaEventsSection from './LifeAreaEventsSection';
import LifeNotesSection from './LifeNotesSection';
import type { LifePageProps } from './LifeOverviewPage';
import LifeSubAreas from './LifeSubAreas';
import LifeValuesSection from './LifeValuesSection';
import { useLifeActions, useLifeArea, useLifeScales, useLifeValueSave } from './useLife';
import './Life.css';

interface LifeAreaPageProps extends LifePageProps {
  readonly areaId: number;
}

/**
 * `/life/<area>`: one area's sub-areas and metrics, set up here, the grids of their values, their scores and charts, the
 * notes written about values, the entries of the diary and tags the area is linked to, and the area's logs of events and
 * things.
 * The area's and each metric's dates (their own, or a life era's) say which periods are tracked.
 */
function LifeAreaPage({ areaId, theme = 'dark', language: rawLanguage, t }: LifeAreaPageProps) {
  const language = resolveLanguage(rawLanguage);
  const navigate = useNavigate();
  const detail = useLifeArea(areaId);
  const actions = useLifeActions();
  const saveValue = useLifeValueSave(areaId);
  const scales = useLifeScales();
  const { eras } = useLifeEraList();
  const eraName = (id: number | null) => (id === null ? null : eras.find((era) => era.id === id)?.name ?? null);
  // The formulas' values follow every value as it is saved (ADR 0031), with the roll-ups and other areas' metrics they read
  const { values, sources, shownMetrics, shownValues, readValues } = useLifeAreaValues(areaId, detail.data, t);
  const chartContext = useLifeChartContext(areaId, t);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const back = { label: t('lifeAllAreas'), onClick: () => navigate(getPathForView('life')) };

  const report = (outcome: string | null, done: string) => {
    setError(outcome ? t(outcome) : '');
    setStatus(outcome ? '' : done);
  };

  if (detail.isPending) {
    return <div className={`life-page ${theme}`}><PageHeader title={t('lifeTitle')} back={back} theme={theme} /><p className="life-muted" role="status">{t('lifeLoading')}</p></div>;
  }
  if (detail.isError) {
    const missing = detail.error.message === 'apiError_LIFE_AREA_NOT_FOUND';
    return (
      <div className={`life-page ${theme}`}>
        <PageHeader title={t('lifeTitle')} back={back} theme={theme} />
        <div className="life-error" role="alert">
          <p>{t(missing ? 'lifeAreaMissing' : 'lifeLoadFailed')}</p>
          {!missing && <button type="button" className="life-button" onClick={() => void detail.refetch()}>{t('lifeRetry')}</button>}
        </div>
      </div>
    );
  }

  const { area, subAreas, metrics, limits } = detail.data;
  const accent = area.color ? ({ '--life-accent': area.color } as CSSProperties) : undefined;
  const areaDates = datesText(area, language, t, eraName(area.eraId));
  return (
    <div className={`life-page ${theme}`} style={accent}>
      <PageHeader
        className="life-area-header"
        title={<><span aria-hidden="true">{area.icon || '🧭'}</span> {area.name}</>}
        subtitle={area.description ? <span className="privacy-text">{area.description}</span> : undefined}
        back={back}
        theme={theme}
      />
      {area.archived && <p className="life-muted">{t('lifeAreaArchivedNote')}</p>}
      {area.sensitive && <p className="life-muted">{t('lifeAreaSensitiveNote')}</p>}
      {areaDates && <p className="life-muted">{areaDates}</p>}
      <p className="sr-only" role="status" aria-live="polite">{status}</p>
      {error && <p className="life-error" role="alert">{error}</p>}

      {values.isError ? (
        <div className="life-error" role="alert">
          <p>{t('lifeLoadFailed')}</p>
          <button type="button" className="life-button" onClick={() => void values.refetch()}>{t('lifeRetry')}</button>
        </div>
      ) : shownValues && (
        <>
          <LifeValuesSection area={area} metrics={shownMetrics} values={shownValues} sources={sources} language={language} onSave={saveValue} onReport={report} t={t} />
          <LifeScoresSection area={area} metrics={shownMetrics} values={shownValues} context={chartContext} language={language} t={t} />
        </>
      )}
      <LifeAreaEventsSection area={area} language={language} t={t} />
      <LifeNotesSection area={area} metrics={metrics} language={language} onReport={report} t={t} />
      <LifeAreaEntriesSection key={`${area.diaryId}-${area.tags.join(',')}`} area={area} language={language} onReport={report} t={t} />
      <LifeLogsSection areaId={area.id} diaryId={area.diaryId} language={language} onReport={report} theme={theme} t={t} />
      <LifeMetricList
        metrics={metrics}
        values={readValues}
        sources={sources}
        subAreas={subAreas}
        scales={scales.data?.scales ?? []}
        eras={eras}
        limit={limits.metrics}
        language={language}
        onCreate={(draft) => actions.createMetric(area.id, draft)}
        onUpdate={(id, changes: LifeMetricChanges) => actions.updateMetric(id, changes)}
        onReorder={(ids) => actions.reorderMetrics(area.id, ids)}
        onDelete={actions.deleteMetric}
        onSucceed={actions.succeedMetric}
        onReport={report}
        theme={theme}
        t={t}
      />
      <LifeSubAreas
        subAreas={subAreas}
        limit={limits.subAreas}
        onCreate={(name) => actions.createSubArea(area.id, name)}
        onRename={actions.updateSubArea}
        onDelete={actions.deleteSubArea}
        onReport={report}
        theme={theme}
        t={t}
      />
    </div>
  );
}

export default LifeAreaPage;

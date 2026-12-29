import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';

import ConfirmModal from '../ConfirmModal/ConfirmModal';
import { useLifeEraList } from '../LifeEras/useLifeEras';
import PageHeader from '../PageHeader/PageHeader';
import type { LifeArea, LifeAreaDraft, LifeTemplateApplied } from '../../services/api';
import type { TranslationFunction } from '../../types';
import { getLifeCheckInPath, getLifeCorrelationsPath, getLifeDashboardPath, getLifeGoalsPath, getLifeTimelinePath, getLifeOutlookPath, getLifeImportPath, getLifeSetupPath } from '../../types/navigation';
import { resolveLanguage } from '../../utils/language';
import LifeAreaCard from './LifeAreaCard';
import LifeAreaForm from './LifeAreaForm';
import { reorderWithin } from './lifeOrder';
import LifeReorderHandle, { LifeReorderHelp } from './LifeReorder';
import LifeScales from './LifeScales';
import LifeExportSection from './LifeExportSection';
import LifeSetup from './LifeSetup';
import LifeSetupNotice from './LifeSetupNotice';
import LifeUpcomingSection from './LifeUpcomingSection';
import type { LifeSetupLocationState } from './LifeSetupPage';
import { useDragOrder } from './useDragOrder';
import { useLifeActions, useLifeAreas } from './useLife';
import './Life.css';

export interface LifePageProps {
  readonly theme?: 'light' | 'dark';
  readonly language?: string;
  readonly t: TranslationFunction;
}

/**
 * `/life`: the writer's areas of life in their order, each opening its own page. Areas are added, edited, moved
 * (dragged, or with the arrow keys on their handle), archived and deleted here; archived ones wait in their own list.
 * A writer with nothing set up is walked through the templates (`LifeSetup`); once one is applied, here or from
 * `/life/setup`, a notice says what it added and can take it back. The writer's scale presets, which ratings share,
 * are kept here too.
 */
function LifeOverviewPage({ theme = 'dark', language: rawLanguage, t }: LifePageProps) {
  const language = resolveLanguage(rawLanguage);
  const areas = useLifeAreas();
  const actions = useLifeActions();
  const { eras } = useLifeEraList();
  const location = useLocation();
  const navigate = useNavigate();
  const [applied, setApplied] = useState<LifeTemplateApplied | null>(() => (location.state as LifeSetupLocationState | null)?.lifeApplied ?? null);
  const [form, setForm] = useState<'add' | number | null>(null);
  const [pendingDelete, setPendingDelete] = useState<LifeArea | null>(null);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const titleRef = useRef<HTMLHeadingElement>(null);
  const all = areas.data?.areas ?? [];
  const active = all.filter((area) => !area.archived);
  const archived = all.filter((area) => area.archived);
  const isFull = areas.data !== undefined && all.length >= areas.data.limit;

  // The notice is read once from `/life/setup`'s hand-over, so going back or reloading does not show it again
  useEffect(() => {
    if ((location.state as LifeSetupLocationState | null)?.lifeApplied) void navigate(location.pathname, { replace: true, state: null });
  }, [location.pathname, location.state, navigate]);

  const report = (outcome: string | null, done: string) => {
    setError(outcome ? t(outcome) : '');
    setStatus(outcome ? '' : done);
    return outcome;
  };

  const save = async (draft: LifeAreaDraft, area?: LifeArea): Promise<string | null> => {
    const outcome = area ? await actions.updateArea(area.id, draft) : await actions.createArea(draft);
    if (outcome) return t(outcome);
    setForm(null);
    report(null, t(area ? 'lifeAreaSaved' : 'lifeAreaAdded', { name: draft.name }));
    return null;
  };

  const move = (from: number, to: number) => {
    const name = active[from]?.name ?? '';
    const ids = reorderWithin(all.map((area) => area.id), active.map((area) => area.id), from, to);
    void actions.reorderAreas(ids).then((outcome) => report(outcome, t('lifeMoved', { name, position: to + 1, count: active.length })));
  };
  const dragProps = useDragOrder(move);

  const archive = async (area: LifeArea, value: boolean) => {
    report(await actions.updateArea(area.id, { archived: value }), t(value ? 'lifeAreaArchived' : 'lifeAreaRestored', { name: area.name }));
  };

  const confirmDelete = async () => {
    const area = pendingDelete;
    setPendingDelete(null);
    if (!area) return;
    report(await actions.deleteArea(area.id), t('lifeAreaDeleted', { name: area.name }));
    titleRef.current?.focus();
  };

  const card = (area: LifeArea, index?: number) => (
    <LifeAreaCard
      area={area}
      language={language}
      handle={index === undefined ? undefined : <LifeReorderHandle name={area.name} index={index} count={active.length} onMove={move} t={t} />}
      onEdit={index === undefined ? undefined : () => setForm(area.id)}
      onArchive={(value) => void archive(area, value)}
      onDelete={() => setPendingDelete(area)}
      t={t}
    />
  );

  return (
    <div className={`life-page ${theme}`}>
      <PageHeader
        title={t('lifeTitle')}
        subtitle={t('lifeIntro')}
        theme={theme}
        titleRef={titleRef}
        actions={form === null && areas.isSuccess && (
          <>
            {active.length > 0 && (
              <Link className="life-button" to={getLifeCheckInPath()}>
                <span className="codicon codicon-checklist" aria-hidden="true" /> {t('lifeCheckInTitle')}
              </Link>
            )}
            {active.length > 0 && (
              <Link className="life-button" to={getLifeDashboardPath()}>
                <span className="codicon codicon-dashboard" aria-hidden="true" /> {t('lifeDashboardsOpen')}
              </Link>
            )}
            {active.length > 0 && (
              <Link className="life-button" to={getLifeCorrelationsPath()}>
                <span className="codicon codicon-graph-scatter" aria-hidden="true" /> {t('lifeCorrelationsOpen')}
              </Link>
            )}
            {active.length > 0 && (
              <Link className="life-button" to={getLifeTimelinePath()}>
                <span className="codicon codicon-history" aria-hidden="true" /> {t('lifeTimelineOpen')}
              </Link>
            )}
            {active.length > 0 && (
              <Link className="life-button" to={getLifeOutlookPath()}>
                <span className="codicon codicon-telescope" aria-hidden="true" /> {t('lifeOutlookOpen')}
              </Link>
            )}
            {active.length > 0 && (
              <Link className="life-button" to={getLifeGoalsPath()}>
                <span className="codicon codicon-target" aria-hidden="true" /> {t('lifeGoalsOpen')}
              </Link>
            )}
            {active.length > 0 && (
              <Link className="life-button" to={getLifeImportPath()}>
                <span className="codicon codicon-table" aria-hidden="true" /> {t('lifeImportOpen')}
              </Link>
            )}
            {!isFull && all.length > 0 && (
              <Link className="life-button" to={getLifeSetupPath()}>
                <span className="codicon codicon-library" aria-hidden="true" /> {t('lifeSetupAddTitle')}
              </Link>
            )}
            {!isFull && (
              <button type="button" className="life-button life-button--primary" onClick={() => setForm('add')}>
                <span className="codicon codicon-add" aria-hidden="true" /> {t('lifeAreaAddTitle')}
              </button>
            )}
          </>
        )}
      />
      <p className="sr-only" role="status" aria-live="polite">{status}</p>
      {error && <p className="life-error" role="alert">{error}</p>}
      {applied && <LifeSetupNotice applied={applied} onDismiss={() => setApplied(null)} language={language} t={t} />}
      {isFull && <p className="life-muted">{t('lifeAreaLimit', { limit: areas.data.limit })}</p>}
      {form === 'add' && <LifeAreaForm eras={eras} onSubmit={(draft) => save(draft)} onCancel={() => setForm(null)} t={t} />}

      {areas.isPending && <p className="life-muted" role="status">{t('lifeLoading')}</p>}
      {areas.isError && (
        <div className="life-error" role="alert">
          <p>{t('lifeLoadFailed')}</p>
          <button type="button" className="life-button" onClick={() => void areas.refetch()}>{t('lifeRetry')}</button>
        </div>
      )}
      {areas.isSuccess && all.length === 0 && form !== 'add' && (
        <>
          <p className="life-muted">{t('lifeSetupIntro')}</p>
          <LifeSetup language={language} ownedAreaNames={[]} onApplied={setApplied} t={t} />
        </>
      )}
      {areas.isSuccess && all.length > 0 && active.length === 0 && form !== 'add' && <p className="life-empty">{t('lifeAreasEmpty')}</p>}

      {active.length > 0 && <LifeUpcomingSection language={language} onReport={report} t={t} />}

      {active.length > 0 && (
        <section aria-labelledby="life-areas-title">
          <h2 id="life-areas-title" className="life-section-title">{t('lifeAreas')}</h2>
          <LifeReorderHelp t={t} />
          <ul className="life-list">
            {active.map((area, index) => (
              <li key={area.id} {...(form === area.id ? {} : dragProps(index))}>
                {form === area.id
                  ? <LifeAreaForm area={area} eras={eras} onSubmit={(draft) => save(draft, area)} onCancel={() => setForm(null)} t={t} />
                  : card(area, index)}
              </li>
            ))}
          </ul>
        </section>
      )}

      {archived.length > 0 && (
        <section aria-labelledby="life-archived-title">
          <h2 id="life-archived-title" className="life-section-title">{t('lifeArchivedAreas')}</h2>
          <p className="life-muted">{t('lifeArchivedAreasHelp')}</p>
          <ul className="life-list">
            {archived.map((area) => <li key={area.id}>{card(area)}</li>)}
          </ul>
        </section>
      )}

      {all.length > 0 && <LifeScales language={language} onReport={report} theme={theme} t={t} />}
      {all.length > 0 && <LifeExportSection areas={all} language={language} t={t} />}

      <ConfirmModal
        isOpen={pendingDelete !== null}
        onClose={() => setPendingDelete(null)}
        onConfirm={() => void confirmDelete()}
        title={t('lifeAreaDeleteTitle', { name: pendingDelete?.name ?? '' })}
        message={t('lifeAreaDeleteMessage')}
        theme={theme}
        t={t}
      />
    </div>
  );
}

export default LifeOverviewPage;

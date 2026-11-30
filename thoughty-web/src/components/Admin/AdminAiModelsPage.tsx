import { useCallback, useEffect, useState } from 'react';

import { useAuthenticatedService } from '../../hooks/useAuthenticatedService';
import { createAdminService, type AiTaskModel, type AiTaskModels, type ServiceResult } from '../../services/api';
import { resolveLanguage } from '../../utils/language';
import PageHeader from '../PageHeader/PageHeader';
import AdminAiModelRow from './AdminAiModelRow';
import type { AdminPageProps } from './adminShared';
import './AdminPage.css';

/**
 * `/admin/ai-models`, for admins (the API refuses anyone else with `ADMIN_ONLY`): every AI task with the model it
 * runs with for writers who chose none, where that model comes from, and its override to set or clear.
 */
function AdminAiModelsPage({ theme = 'dark', language, t }: AdminPageProps) {
    const service = useAuthenticatedService(createAdminService);
    const dates = new Intl.DateTimeFormat(resolveLanguage(language), { dateStyle: 'medium', timeStyle: 'short' });
    const [models, setModels] = useState<AiTaskModels | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [notice, setNotice] = useState('');

    const load = useCallback(async () => {
        setError(null);
        const result = await service.listModels();
        if (result.data) setModels(result.data);
        else setError(result.error ?? 'adminModelsLoadError');
    }, [service]);

    useEffect(() => {
        void load();
    }, [load]);

    const apply = async (result: ServiceResult<AiTaskModel>, message: string): Promise<string | null> => {
        if (!result.data) return result.error ?? 'adminModelSaveError';
        const changed = result.data;
        setModels((current) => current && { ...current, tasks: current.tasks.map((task) => (task.task === changed.task ? changed : task)) });
        setNotice(t(message, { task: t(`adminAiTask_${changed.task}`), model: changed.model }));
        return null;
    };

    return (
        <section className={`admin-page ${theme}`} aria-labelledby="admin-models-heading">
            <PageHeader
                title={t('adminAiModels')}
                titleId="admin-models-heading"
                subtitle={t('adminAiModelsIntro', { seconds: models?.cacheSeconds ?? 30 })}
                theme={theme}
            />
            <p className="admin-notice" role="status">{notice}</p>
            {error && (
                <div className="admin-state error" role="alert">
                    <p>{t(error)}</p>
                    <button type="button" className="admin-primary" onClick={() => void load()}>{t('tryAgain')}</button>
                </div>
            )}
            {!error && models === null && <output className="admin-state">{t('loading')}</output>}
            {models && (
                <ul className="admin-list">
                    {models.tasks.map((task) => (
                        <AdminAiModelRow
                            key={task.task}
                            task={task}
                            dates={dates}
                            onSave={async (model) => apply(await service.setModel(task.task, model), 'adminModelSaved')}
                            onClear={async () => apply(await service.clearModel(task.task), 'adminModelCleared')}
                            t={t}
                        />
                    ))}
                </ul>
            )}
        </section>
    );
}

export default AdminAiModelsPage;

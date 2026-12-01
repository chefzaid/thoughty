import { useCallback, useEffect, useState } from 'react';

import { useAuthenticatedService } from '../../hooks/useAuthenticatedService';
import { createAdminSettingsService, type AdminSettings } from '../../services/api';
import { setAppLimits, type AppLimits } from '../../utils/appLimits';
import { requestAppStatusCheck } from '../../utils/appStatusCheck';
import { resolveLanguage } from '../../utils/language';
import PageHeader from '../PageHeader/PageHeader';
import AdminAnnouncementSection from './AdminAnnouncementSection';
import AdminLimitsSection from './AdminLimitsSection';
import AdminMaintenanceSection from './AdminMaintenanceSection';
import type { AdminPageProps } from './adminShared';
import type { SettingsChange } from './adminSettingsShared';
import './AdminPage.css';

/**
 * `/admin/settings`, for admins (the API refuses anyone else with `ADMIN_ONLY`): the announcement every signed-in
 * writer sees, read-only maintenance, and the limits with their defaults and bounds. Every change is logged with
 * the admin's optional note, and reaches every server within the cache time the page says.
 */
function AdminSettingsPage({ theme = 'dark', language, t }: AdminPageProps) {
    const service = useAuthenticatedService(createAdminSettingsService);
    const dates = new Intl.DateTimeFormat(resolveLanguage(language), { dateStyle: 'medium', timeStyle: 'short' });
    const [settings, setSettings] = useState<AdminSettings | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [notice, setNotice] = useState('');

    const show = useCallback((next: AdminSettings) => {
        setSettings(next);
        // This admin's own app follows the limits at once
        setAppLimits(Object.fromEntries(next.limits.map((limit) => [limit.key, limit.value])) as unknown as AppLimits);
    }, []);

    const load = useCallback(async () => {
        setError(null);
        const result = await service.get();
        if (result.data) show(result.data);
        else setError(result.error ?? 'adminSettingsLoadError');
    }, [service, show]);

    useEffect(() => {
        void load();
    }, [load]);

    const apply: SettingsChange = (result, message) => {
        if (!result.data) return result.error ?? 'adminSettingsSaveError';
        show(result.data);
        setNotice(message);
        // The admin's own banners follow at once
        requestAppStatusCheck();
        return null;
    };

    return (
        <section className={`admin-page ${theme}`} aria-labelledby="admin-settings-heading">
            <PageHeader
                title={t('adminAppSettings')}
                titleId="admin-settings-heading"
                subtitle={t('adminAppSettingsIntro', { seconds: settings?.cacheSeconds ?? 30 })}
                theme={theme}
            />
            <p className="admin-notice" role="status">{notice}</p>
            {error && (
                <div className="admin-state error" role="alert">
                    <p>{t(error)}</p>
                    <button type="button" className="admin-primary" onClick={() => void load()}>{t('tryAgain')}</button>
                </div>
            )}
            {!error && settings === null && <output className="admin-state">{t('loading')}</output>}
            {settings && (
                <div className="admin-settings">
                    <AdminMaintenanceSection settings={settings} service={service} apply={apply} dates={dates} t={t} />
                    <AdminAnnouncementSection settings={settings} service={service} apply={apply} dates={dates} theme={theme} language={language} t={t} />
                    <AdminLimitsSection settings={settings} service={service} apply={apply} dates={dates} t={t} />
                </div>
            )}
        </section>
    );
}

export default AdminSettingsPage;

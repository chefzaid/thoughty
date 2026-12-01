import { useId, useState, type FormEvent } from 'react';

import { ADMIN_SETTING_TEXT_MAX_LENGTH, AdminNoteField, type AdminSettingsSectionProps } from './adminSettingsShared';

/**
 * Admin › App settings › Read-only maintenance: whether it is on (since when, by whom), the message writers read
 * under the app's own words, and turning it on, changing the message, or turning it off.
 */
function AdminMaintenanceSection({ settings, service, apply, dates, t }: AdminSettingsSectionProps) {
    const { maintenance, cacheSeconds } = settings;
    const id = useId();
    const [message, setMessage] = useState(maintenance.message ?? '');
    const [note, setNote] = useState('');
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);

    const run = async (readOnly: boolean) => {
        if (busy) return;
        setBusy(true);
        const notice = t(readOnly ? 'adminMaintenanceOnNotice' : 'adminMaintenanceOffNotice', { seconds: cacheSeconds });
        const failure = apply(await service.setMaintenance(readOnly, message, note), notice);
        setBusy(false);
        setError(failure ? t(failure) : '');
        if (!failure) setNote('');
    };

    const submit = (event: FormEvent) => {
        event.preventDefault();
        void run(true);
    };

    const since = maintenance.since ? dates.format(new Date(maintenance.since)) : '';
    const state = !maintenance.readOnly
        ? t('adminMaintenanceStateOff')
        : maintenance.updatedBy
            ? t('adminMaintenanceStateOn', { date: since, admin: maintenance.updatedBy })
            : t('adminMaintenanceStateOnGone', { date: since });

    return (
        <section className="admin-card admin-settings-section" aria-labelledby={`${id}-heading`}>
            <div className="admin-model-heading">
                <h2 id={`${id}-heading`}>{t('adminMaintenanceHeading')}</h2>
                <span className={`admin-badge ${maintenance.readOnly ? 'off' : ''}`}>{state}</span>
            </div>
            <p className="admin-meta">{t('adminMaintenanceIntro')}</p>
            <form className="admin-model-form" onSubmit={submit} noValidate>
                <div className="admin-settings-field">
                    <label className="admin-field" htmlFor={`${id}-message`}>{t('adminMaintenanceMessage')}</label>
                    <textarea
                        id={`${id}-message`}
                        rows={2}
                        value={message}
                        maxLength={ADMIN_SETTING_TEXT_MAX_LENGTH}
                        aria-describedby={`${id}-message-hint`}
                        onChange={(event) => setMessage(event.target.value)}
                    />
                    <p id={`${id}-message-hint`} className="admin-meta">{t('adminMaintenanceMessageHint')}</p>
                </div>
                <AdminNoteField value={note} onChange={setNote} t={t} />
                <div className="admin-inline">
                    <button type="submit" className={maintenance.readOnly ? 'admin-secondary' : 'admin-danger'} aria-disabled={busy}>
                        {t(maintenance.readOnly ? 'adminMaintenanceUpdate' : 'adminMaintenanceTurnOn')}
                    </button>
                    {maintenance.readOnly && (
                        <button type="button" className="admin-primary" aria-disabled={busy} onClick={() => void run(false)}>
                            {t('adminMaintenanceTurnOff')}
                        </button>
                    )}
                </div>
                {error && <p className="admin-error" role="alert">{error}</p>}
            </form>
        </section>
    );
}

export default AdminMaintenanceSection;

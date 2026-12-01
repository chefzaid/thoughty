import { useId, useState } from 'react';

import type { AdminLimit } from '../../services/api';
import AdminLimitRow from './AdminLimitRow';
import { AdminNoteField, type AdminSettingsSectionProps } from './adminSettingsShared';

/**
 * Admin › App settings › Limits: each limit in effect with its default and bounds, set or reset one at a time, the
 * note below going with the next change.
 */
function AdminLimitsSection({ settings, service, apply, dates, t }: AdminSettingsSectionProps) {
    const id = useId();
    const [note, setNote] = useState('');
    const format = (limit: AdminLimit, value: number) => t(`adminLimitUnit_${limit.unit}`, { value });

    const change = async (limit: AdminLimit, value: number | null): Promise<string | null> => {
        const name = t(`adminLimit_${limit.key}`);
        const result = value === null ? await service.resetLimit(limit.key, note) : await service.setLimit(limit.key, value, note);
        const failure = apply(
            result,
            value === null
                ? t('adminLimitResetNotice', { limit: name, value: format(limit, limit.default) })
                : t('adminLimitSaved', { limit: name, value: format(limit, value) }),
        );
        if (!failure) setNote('');
        return failure;
    };

    return (
        <section className="admin-card admin-settings-section" aria-labelledby={`${id}-heading`}>
            <h2 id={`${id}-heading`}>{t('adminLimitsHeading')}</h2>
            <p className="admin-meta">{t('adminLimitsIntro')}</p>
            <AdminNoteField value={note} onChange={setNote} t={t} />
            <ul className="admin-limits">
                {settings.limits.map((limit) => (
                    <AdminLimitRow
                        key={limit.key}
                        limit={limit}
                        dates={dates}
                        format={(value) => format(limit, value)}
                        onSave={(value) => change(limit, value)}
                        onReset={() => change(limit, null)}
                        t={t}
                    />
                ))}
            </ul>
        </section>
    );
}

export default AdminLimitsSection;

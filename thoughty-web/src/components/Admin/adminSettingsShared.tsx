import { useId } from 'react';

import type { AdminSettings, AdminSettingsService, ServiceResult } from '../../services/api';
import type { TranslationFunction } from '../../types';

/** How long an admin's note on a change, an announcement in one language, and a maintenance message may be. */
export const ADMIN_SETTING_TEXT_MAX_LENGTH = 500;

/**
 * Hands a change's result to the page, which shows the settings it answers and `notice`; answers the translation key
 * of what went wrong, or null.
 */
export type SettingsChange = (result: ServiceResult<AdminSettings>, notice: string) => string | null;

/** What each section of Admin › App settings takes. */
export interface AdminSettingsSectionProps {
    readonly settings: AdminSettings;
    readonly service: AdminSettingsService;
    readonly apply: SettingsChange;
    readonly dates: Intl.DateTimeFormat;
    readonly t: TranslationFunction;
}

interface AdminNoteFieldProps {
    readonly value: string;
    readonly onChange: (value: string) => void;
    readonly t: TranslationFunction;
}

/** The admin's optional note for the log, which only admins read. */
export function AdminNoteField({ value, onChange, t }: AdminNoteFieldProps) {
    const id = useId();
    return (
        <div className="admin-settings-field">
            <label className="admin-field" htmlFor={id}>{t('adminNoteLabel')}</label>
            <input
                id={id}
                value={value}
                maxLength={ADMIN_SETTING_TEXT_MAX_LENGTH}
                autoComplete="off"
                aria-describedby={`${id}-hint`}
                onChange={(event) => onChange(event.target.value)}
            />
            <p id={`${id}-hint`} className="admin-meta">{t('adminNoteHint')}</p>
        </div>
    );
}

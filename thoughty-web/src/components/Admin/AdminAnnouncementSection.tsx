import { useId, useState, type FormEvent } from 'react';

import type { AnnouncementSeverity } from '../../services/api';
import { resolveLanguage } from '../../utils/language';
import { LANGUAGES, type Language } from '../../utils/translations';
import AnnouncementBanner from '../AppStatus/AnnouncementBanner';
import { announcementLanguage, announcementText } from '../AppStatus/announcementText';
import { ADMIN_SETTING_TEXT_MAX_LENGTH, AdminNoteField, type AdminSettingsSectionProps } from './adminSettingsShared';

const SEVERITIES: readonly AnnouncementSeverity[] = ['info', 'warning'];
const TEXT_LABELS: Record<Language, string> = { en: 'adminAnnouncementEn', fr: 'adminAnnouncementFr', es: 'adminAnnouncementEs' };

/** A moment as a `datetime-local` field shows it, in the admin's time zone (`2026-12-06T10:00`). */
function toLocalInput(iso: string | null): string {
    if (!iso) return '';
    const date = new Date(iso);
    const pad = (value: number) => String(value).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

interface AdminAnnouncementSectionProps extends AdminSettingsSectionProps {
    readonly theme: 'light' | 'dark';
    readonly language?: string;
}

/**
 * Admin › App settings › Announcement: what is published (by whom, until when), a form in English, French and Spanish with
 * the kind and an optional end, a preview as writers in each language see it, and publishing or unpublishing.
 */
function AdminAnnouncementSection({ settings, service, apply, dates, theme, language, t }: AdminAnnouncementSectionProps) {
    const { announcement } = settings;
    const id = useId();
    const [texts, setTexts] = useState<Record<Language, string>>({ en: announcement?.en ?? '', fr: announcement?.fr ?? '', es: announcement?.es ?? '' });
    const [severity, setSeverity] = useState<AnnouncementSeverity>(announcement?.severity ?? 'info');
    const [endsAt, setEndsAt] = useState(toLocalInput(announcement?.endsAt ?? null));
    const [note, setNote] = useState('');
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);
    const languageNames = new Intl.DisplayNames(resolveLanguage(language), { type: 'language' });
    const hasText = LANGUAGES.some((code) => texts[code].trim());

    const run = async (action: () => ReturnType<typeof service.unpublishAnnouncement>, notice: string) => {
        if (busy) return;
        setBusy(true);
        const failure = apply(await action(), t(notice));
        setBusy(false);
        setError(failure ? t(failure) : '');
        if (!failure) setNote('');
    };

    const submit = (event: FormEvent) => {
        event.preventDefault();
        if (!hasText) {
            setError(t('adminAnnouncementNeedsText'));
            return;
        }
        const end = endsAt ? new Date(endsAt) : null;
        if (end && !(end.getTime() > Date.now())) {
            setError(t('adminAnnouncementEndInPast'));
            return;
        }
        const input = { en: texts.en.trim(), fr: texts.fr.trim(), es: texts.es.trim(), severity, ...(end ? { endsAt: end.toISOString() } : {}), ...(note.trim() ? { note: note.trim() } : {}) };
        void run(() => service.publishAnnouncement(input), 'adminAnnouncementPublishedNotice');
    };

    const published = announcement && dates.format(new Date(announcement.publishedAt));

    return (
        <section className="admin-card admin-settings-section" aria-labelledby={`${id}-heading`}>
            <h2 id={`${id}-heading`}>{t('adminAnnouncementHeading')}</h2>
            <p className="admin-meta">{t('adminAnnouncementIntro')}</p>
            {!announcement && <p className="admin-meta">{t('adminAnnouncementNone')}</p>}
            {announcement && (
                <p className="admin-meta">
                    {announcement.updatedBy
                        ? t('adminAnnouncementPublished', { date: published ?? '', admin: announcement.updatedBy })
                        : t('adminAnnouncementPublishedGone', { date: published ?? '' })}{' '}
                    {!announcement.showing && t('adminAnnouncementEnded')}
                    {announcement.showing && announcement.endsAt && t('adminAnnouncementEnds', { date: dates.format(new Date(announcement.endsAt)) })}
                </p>
            )}
            <form className="admin-model-form" onSubmit={submit} noValidate>
                {LANGUAGES.map((code) => (
                    <div className="admin-settings-field" key={code}>
                        <label className="admin-field" htmlFor={`${id}-${code}`}>{t(TEXT_LABELS[code])}</label>
                        <textarea
                            id={`${id}-${code}`}
                            lang={code}
                            rows={3}
                            value={texts[code]}
                            maxLength={ADMIN_SETTING_TEXT_MAX_LENGTH}
                            aria-describedby={`${id}-text-hint`}
                            onChange={(event) => setTexts((current) => ({ ...current, [code]: event.target.value }))}
                        />
                    </div>
                ))}
                <p id={`${id}-text-hint`} className="admin-meta">{t('adminAnnouncementTextHint')}</p>
                <div className="admin-settings-row">
                    <div className="admin-settings-field">
                        <label className="admin-field" htmlFor={`${id}-severity`}>{t('adminAnnouncementSeverity')}</label>
                        <select id={`${id}-severity`} value={severity} onChange={(event) => setSeverity(event.target.value as AnnouncementSeverity)}>
                            {SEVERITIES.map((kind) => <option key={kind} value={kind}>{t(`adminSeverity_${kind}`)}</option>)}
                        </select>
                    </div>
                    <div className="admin-settings-field">
                        <label className="admin-field" htmlFor={`${id}-ends`}>{t('adminAnnouncementEndsAt')}</label>
                        <input id={`${id}-ends`} type="datetime-local" value={endsAt} aria-describedby={`${id}-ends-hint`} onChange={(event) => setEndsAt(event.target.value)} />
                        <p id={`${id}-ends-hint`} className="admin-meta">{t('adminAnnouncementEndsAtHint')}</p>
                    </div>
                </div>
                <AdminNoteField value={note} onChange={setNote} t={t} />
                <div className="admin-settings-preview" aria-labelledby={`${id}-preview`} role="group">
                    <h3 id={`${id}-preview`}>{t('adminAnnouncementPreview')}</h3>
                    {!hasText && <p className="admin-meta">{t('adminAnnouncementPreviewEmpty')}</p>}
                    {hasText && LANGUAGES.map((code) => (
                        <div key={code}>
                            <p className="admin-meta">{t('adminAnnouncementPreviewIn', { language: languageNames.of(code) ?? code })}</p>
                            {/* A writer in a language left empty reads another one */}
                            <div lang={announcementLanguage(texts, code)}>
                                <AnnouncementBanner
                                    kind={severity}
                                    icon={severity === 'warning' ? 'warning' : 'megaphone'}
                                    label={t(`announcementLabel_${severity}`)}
                                    text={announcementText(texts, code)}
                                    theme={theme}
                                    preview
                                    t={t}
                                />
                            </div>
                        </div>
                    ))}
                </div>
                <p className="admin-meta">{t('adminAnnouncementPublishHint')}</p>
                <div className="admin-inline">
                    <button type="submit" className="admin-primary" aria-disabled={busy}>{t('adminAnnouncementPublish')}</button>
                    {announcement && (
                        <button
                            type="button"
                            className="admin-secondary"
                            aria-disabled={busy}
                            onClick={() => void run(() => service.unpublishAnnouncement(note), 'adminAnnouncementUnpublishedNotice')}
                        >
                            {t('adminAnnouncementUnpublish')}
                        </button>
                    )}
                </div>
                {error && <p className="admin-error" role="alert">{error}</p>}
            </form>
        </section>
    );
}

export default AdminAnnouncementSection;

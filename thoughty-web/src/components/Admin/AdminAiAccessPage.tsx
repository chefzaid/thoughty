import { useCallback, useEffect, useId, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';

import { useAuthenticatedService } from '../../hooks/useAuthenticatedService';
import { createAdminService, type AiDisabledWriter, type AiWriter } from '../../services/api';
import { resolveLanguage } from '../../utils/language';
import PageHeader from '../PageHeader/PageHeader';
import AiAccessForm from './AiAccessForm';
import type { AdminPageProps } from './adminShared';
import './AdminPage.css';

/**
 * `/admin/ai-access`, for admins (the API refuses anyone else with `ADMIN_ONLY`): finding a writer by username or id
 * (`?writer=` finds one at once, as the usage page links), turning AI off for them or back on with a note, and the
 * writers with AI off now, each of whom can have it back.
 */
function AdminAiAccessPage({ theme = 'dark', language, t }: AdminPageProps) {
    const service = useAuthenticatedService(createAdminService);
    const dates = new Intl.DateTimeFormat(resolveLanguage(language), { dateStyle: 'medium', timeStyle: 'short' });
    const [searchParams] = useSearchParams();
    // The writer the address names (a link from the usage page), looked up once the page opens
    const [linkedWriter] = useState(() => searchParams.get('writer')?.trim() ?? '');
    const [query, setQuery] = useState(linkedWriter);
    const [found, setFound] = useState<AiWriter | null>(null);
    const [findError, setFindError] = useState('');
    const [disabled, setDisabled] = useState<AiDisabledWriter[] | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [notice, setNotice] = useState('');
    const id = useId();

    const loadDisabled = useCallback(async () => {
        setError(null);
        const result = await service.listDisabled();
        if (result.data) setDisabled(result.data.writers);
        else setError(result.error ?? 'adminAccessLoadError');
    }, [service]);

    const find = useCallback(async (writer: string) => {
        setFound(null);
        const result = await service.lookupWriter(writer);
        if (result.data) setFound(result.data);
        else setFindError(result.error ?? 'adminAccessLookupError');
    }, [service]);

    useEffect(() => {
        void loadDisabled();
    }, [loadDisabled]);

    useEffect(() => {
        if (linkedWriter) void find(linkedWriter);
    }, [find, linkedWriter]);

    const submitFind = async (event: FormEvent) => {
        event.preventDefault();
        if (!query.trim()) {
            setFindError('adminAccessFindRequired');
            return;
        }
        await find(query.trim());
    };

    const change = async (writer: AiWriter, enable: boolean, note: string): Promise<string | null> => {
        const result = await service.setAccess(writer.id, enable, note);
        if (!result.data) return result.error ?? 'adminAccessSaveError';
        const { changedAt } = result.data;
        setNotice(t(enable ? 'adminAccessTurnedOn' : 'adminAccessTurnedOff', { username: writer.username }));
        setFound((current) => (current?.id === writer.id ? { ...current, aiDisabledAt: enable ? null : changedAt } : current));
        await loadDisabled();
        return null;
    };

    const status = (writer: AiWriter) =>
        writer.aiDisabledAt ? t('adminAccessOffSince', { date: dates.format(new Date(writer.aiDisabledAt)) }) : t('adminAccessOn');

    return (
        <section className={`admin-page ${theme}`} aria-labelledby="admin-access-heading">
            <PageHeader title={t('adminAiAccess')} titleId="admin-access-heading" subtitle={t('adminAccessIntro')} theme={theme} />
            <p className="admin-notice" role="status">{notice}</p>
            <section className="admin-card" aria-labelledby={`${id}-find`}>
                <h2 id={`${id}-find`}>{t('adminAccessFindHeading')}</h2>
                <form className="admin-inline" onSubmit={(event) => void submitFind(event)} noValidate>
                    <label className="sr-only" htmlFor={`${id}-writer`}>{t('adminAccessFindLabel')}</label>
                    <input
                        id={`${id}-writer`}
                        value={query}
                        placeholder={t('adminAccessFindLabel')}
                        maxLength={100}
                        autoComplete="off"
                        aria-invalid={findError ? true : undefined}
                        aria-describedby={findError ? `${id}-find-error` : undefined}
                        onChange={(event) => {
                            setQuery(event.target.value);
                            setFindError('');
                        }}
                    />
                    <button type="submit" className="admin-primary">{t('adminAccessFind')}</button>
                </form>
                {findError && <p id={`${id}-find-error`} className="admin-error" role="alert">{t(findError)}</p>}
                {found && (
                    <div className="admin-writer" aria-live="polite">
                        <h3>{found.username}</h3>
                        <p className="admin-meta">{t('adminAccessWriterId', { id: found.id })} · {status(found)}</p>
                        <AiAccessForm
                            key={`${found.id}-${found.aiDisabledAt ?? 'on'}`}
                            username={found.username}
                            enable={found.aiDisabledAt !== null}
                            onSubmit={(note) => change(found, found.aiDisabledAt !== null, note)}
                            t={t}
                        />
                    </div>
                )}
            </section>
            <section className="admin-card" aria-labelledby={`${id}-disabled`}>
                <h2 id={`${id}-disabled`}>{t('adminAccessDisabledHeading')}</h2>
                {error && (
                    <div className="admin-state error" role="alert">
                        <p>{t(error)}</p>
                        <button type="button" className="admin-primary" onClick={() => void loadDisabled()}>{t('tryAgain')}</button>
                    </div>
                )}
                {!error && disabled === null && <output className="admin-state">{t('loading')}</output>}
                {disabled?.length === 0 && <p className="admin-state">{t('adminAccessDisabledEmpty')}</p>}
                {disabled && disabled.length > 0 && (
                    <ul className="admin-writers">
                        {disabled.map((writer) => (
                            <li key={writer.id} className="admin-writer">
                                <h3>{writer.username}</h3>
                                <p className="admin-meta">{t('adminAccessWriterId', { id: writer.id })} · {status(writer)}</p>
                                {writer.note && (
                                    <p className="admin-note">
                                        {writer.disabledBy
                                            ? t('adminAccessNoteBy', { admin: writer.disabledBy, note: writer.note })
                                            : t('adminAccessNoteByGone', { note: writer.note })}
                                    </p>
                                )}
                                <AiAccessForm username={writer.username} enable onSubmit={(note) => change(writer, true, note)} t={t} />
                            </li>
                        ))}
                    </ul>
                )}
            </section>
        </section>
    );
}

export default AdminAiAccessPage;

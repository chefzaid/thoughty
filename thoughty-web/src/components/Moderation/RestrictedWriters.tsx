import { useCallback, useEffect, useState } from 'react';

import type { ModerationService, RestrictedWriter } from '../../services/api';
import type { TranslationFunction } from '../../types';
import type { Language } from '../../utils/translations';
import RestrictedWriterItem from './RestrictedWriterItem';

interface RestrictedWritersProps {
    readonly service: ModerationService;
    readonly language: Language;
    /** Says on the page that a writer may share again. */
    readonly onLifted: (message: string) => void;
    readonly t: TranslationFunction;
}

/**
 * The writers suspended or banned from sharing now, on the moderation page, each with **Lift restriction**. A
 * lifted writer leaves the list; the entries moderation hid stay hidden, as the section says.
 */
function RestrictedWriters({ service, language, onLifted, t }: RestrictedWritersProps) {
    const [writers, setWriters] = useState<RestrictedWriter[] | null>(null);
    const [error, setError] = useState<string | null>(null);

    const load = useCallback(async () => {
        setError(null);
        const result = await service.listRestrictedWriters();
        if (result.data) setWriters(result.data.writers);
        else setError(result.error ?? 'moderationRestrictedLoadError');
    }, [service]);

    useEffect(() => {
        void load();
    }, [load]);

    const lift = async (writer: RestrictedWriter, note: string): Promise<string | null> => {
        const result = await service.lift(writer.id, note);
        if (!result.data) {
            // Someone else lifted it, or the account is gone: it is no longer restricted either way
            if (result.error === 'apiError_MODERATION_NOTHING_TO_LIFT' || result.error === 'apiError_MODERATION_WRITER_NOT_FOUND') {
                setWriters((current) => current?.filter((item) => item.id !== writer.id) ?? null);
                onLifted(t(result.error));
                return null;
            }
            return result.error ?? 'moderationLiftError';
        }
        setWriters((current) => current?.filter((item) => item.id !== writer.id) ?? null);
        onLifted(t('moderationLifted', { username: writer.username }));
        return null;
    };

    return (
        <section className="moderation-restricted" aria-labelledby="moderation-restricted-heading">
            <h2 id="moderation-restricted-heading">{t('moderationRestrictedHeading')}</h2>
            <p className="moderation-meta">{t('moderationRestrictedIntro')}</p>
            {error && (
                <div className="moderation-state error" role="alert">
                    <p>{t(error)}</p>
                    <button type="button" onClick={() => void load()}>{t('tryAgain')}</button>
                </div>
            )}
            {!error && writers === null && <p className="moderation-state">{t('loading')}</p>}
            {!error && writers?.length === 0 && <p className="moderation-state">{t('moderationRestrictedEmpty')}</p>}
            {writers && writers.length > 0 && (
                <ul className="moderation-restricted-list">
                    {writers.map((writer) => (
                        <RestrictedWriterItem
                            key={writer.id}
                            writer={writer}
                            language={language}
                            onLift={(note) => lift(writer, note)}
                            t={t}
                        />
                    ))}
                </ul>
            )}
        </section>
    );
}

export default RestrictedWriters;

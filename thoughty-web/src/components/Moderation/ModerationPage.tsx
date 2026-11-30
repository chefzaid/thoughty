import { useCallback, useEffect, useState } from 'react';

import { useAuthenticatedService } from '../../hooks/useAuthenticatedService';
import { createModerationService, type ModerationCase, type ModerationDecision } from '../../services/api';
import type { TranslationFunction } from '../../types';
import { resolveLanguage } from '../../utils/language';
import PageHeader from '../PageHeader/PageHeader';
import ModerationCaseCard from './ModerationCaseCard';
import RestrictedWriters from './RestrictedWriters';
import './ModerationPage.css';

interface ModerationPageProps {
    readonly theme?: 'light' | 'dark';
    readonly language?: string;
    readonly t: TranslationFunction;
}

/**
 * `/moderation`, for admins (the API refuses anyone else with `ADMIN_ONLY`): the entries readers reported, most
 * severe first, each with its decision (a decided case leaves the list), then the writers suspended or banned from
 * sharing, each of whom the admin can let share again.
 */
function ModerationPage({ theme = 'dark', language, t }: ModerationPageProps) {
    const service = useAuthenticatedService(createModerationService);
    const uiLanguage = resolveLanguage(language);
    const [cases, setCases] = useState<ModerationCase[] | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [notice, setNotice] = useState('');

    const load = useCallback(async () => {
        setError(null);
        const result = await service.listCases();
        if (result.data) setCases(result.data.cases);
        else setError(result.error ?? 'moderationLoadError');
    }, [service]);

    useEffect(() => {
        void load();
    }, [load]);

    const decide = async (entryCase: ModerationCase, decision: ModerationDecision): Promise<string | null> => {
        const result = await service.decide(entryCase.entry.id, decision);
        if (!result.data) return result.error ?? 'moderationDecisionError';
        setCases((current) => current?.filter((item) => item.entry.id !== entryCase.entry.id) ?? null);
        setNotice(t('moderationDecided', { username: entryCase.entry.writer.username }));
        return null;
    };

    return (
        <section className={`moderation-page ${theme}`} aria-labelledby="moderation-heading">
            <PageHeader title={t('moderation')} titleId="moderation-heading" subtitle={t('moderationIntro')} theme={theme} />
            <p className="moderation-notice" role="status">{notice}</p>
            {error && (
                <div className="moderation-state error" role="alert">
                    <p>{t(error)}</p>
                    <button type="button" onClick={() => void load()}>{t('tryAgain')}</button>
                </div>
            )}
            {!error && cases === null && <output className="moderation-state">{t('loading')}</output>}
            {!error && cases?.length === 0 && <p className="moderation-state">{t('moderationEmpty')}</p>}
            {cases && cases.length > 0 && (
                <div className="moderation-list">
                    {cases.map((entryCase) => (
                        <ModerationCaseCard
                            key={entryCase.entry.id}
                            entryCase={entryCase}
                            language={uiLanguage}
                            onDecide={(decision) => decide(entryCase, decision)}
                            t={t}
                        />
                    ))}
                </div>
            )}
            {/* Once the queue answered, so that someone the API refuses sees that once */}
            {cases !== null && <RestrictedWriters service={service} language={uiLanguage} onLifted={setNotice} t={t} />}
        </section>
    );
}

export default ModerationPage;

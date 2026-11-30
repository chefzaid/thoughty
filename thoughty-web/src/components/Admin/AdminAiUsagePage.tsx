import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { useAuthenticatedService } from '../../hooks/useAuthenticatedService';
import { createAdminService, type AdminAiUsage, type AiUsagePeriod } from '../../services/api';
import { getPathForView } from '../../types';
import { resolveLanguage } from '../../utils/language';
import { formatNumber, formatUsd } from '../../utils/numberFormat';
import { pluralPhrase } from '../../utils/pluralPhrase';
import PageHeader from '../PageHeader/PageHeader';
import AdminUsageTable from './AdminUsageTable';
import type { AdminPageProps } from './adminShared';
import './AdminPage.css';

const PERIODS: readonly AiUsagePeriod[] = [7, 30, 90];

/**
 * `/admin/ai-usage`, for admins (the API refuses anyone else with `ADMIN_ONLY`): the AI calls, tokens and cost of
 * the last 7, 30 or 90 days, per model, per task and per key, and the writers who used the most tokens, by username
 * and id alone, each with a link to their AI access. Calls recorded before the task was show as "Not recorded", with
 * a note giving how many there are.
 */
function AdminAiUsagePage({ theme = 'dark', language, t }: AdminPageProps) {
    const service = useAuthenticatedService(createAdminService);
    const locale = resolveLanguage(language);
    const [days, setDays] = useState<AiUsagePeriod>(30);
    const [usage, setUsage] = useState<AdminAiUsage | null>(null);
    const [error, setError] = useState<string | null>(null);

    const load = useCallback(async () => {
        setError(null);
        const result = await service.usage(days);
        if (result.data) setUsage(result.data);
        else setError(result.error ?? 'adminUsageLoadError');
    }, [days, service]);

    useEffect(() => {
        void load();
    }, [load]);

    const shown = usage?.days === days ? usage : null;
    const notRecorded = shown?.byTask.find((row) => row.task === null)?.requests ?? 0;

    return (
        <section className={`admin-page ${theme}`} aria-labelledby="admin-usage-heading">
            <PageHeader title={t('adminAiUsage')} titleId="admin-usage-heading" subtitle={t('adminUsageIntro')} theme={theme} />
            <fieldset className="admin-periods">
                <legend>{t('adminUsagePeriod')}</legend>
                {PERIODS.map((period) => (
                    <label key={period} className={period === days ? 'selected' : undefined}>
                        <input type="radio" name="admin-usage-period" checked={period === days} onChange={() => setDays(period)} />
                        {t('adminUsageDays', { days: period })}
                    </label>
                ))}
            </fieldset>
            {error && (
                <div className="admin-state error" role="alert">
                    <p>{t(error)}</p>
                    <button type="button" className="admin-primary" onClick={() => void load()}>{t('tryAgain')}</button>
                </div>
            )}
            {!error && shown === null && <output className="admin-state">{t('loading')}</output>}
            {shown && (
                <>
                    <p className="admin-meta">
                        {t('adminUsageSince', { date: new Intl.DateTimeFormat(locale, { dateStyle: 'long' }).format(new Date(shown.since)) })}
                    </p>
                    <dl className="admin-totals">
                        <div><dt>{t('adminUsageRequests')}</dt><dd>{formatNumber(shown.totals.requests, locale)}</dd></div>
                        <div><dt>{t('adminUsagePromptTokens')}</dt><dd>{formatNumber(shown.totals.promptTokens, locale)}</dd></div>
                        <div><dt>{t('adminUsageCompletionTokens')}</dt><dd>{formatNumber(shown.totals.completionTokens, locale)}</dd></div>
                        <div><dt>{t('adminUsageCost')}</dt><dd>{formatUsd(shown.totals.cost, locale)}</dd></div>
                    </dl>
                    {shown.totals.requests === 0 && <p className="admin-state">{t('adminUsageEmpty')}</p>}
                    <div className="admin-usage-pair">
                        <AdminUsageTable
                            caption={t('adminUsageByModel')}
                            head={t('adminUsageModel')}
                            rows={shown.byModel.map((row) => ({ ...row, key: row.model, name: <code>{row.model}</code> }))}
                            language={locale}
                            t={t}
                        />
                        <AdminUsageTable
                            caption={t('adminUsageByTask')}
                            head={t('adminUsageTask')}
                            rows={shown.byTask.map((row) => ({
                                ...row,
                                key: row.task ?? 'not-recorded',
                                name: row.task ? t(`aiTask_${row.task}`) : t('aiTaskNotRecorded'),
                            }))}
                            language={locale}
                            t={t}
                        />
                    </div>
                    <AdminUsageTable
                        caption={t('adminUsageByKey')}
                        head={t('adminUsageKey')}
                        rows={shown.byKey.map((row) => ({ ...row, name: t(`adminUsageKey_${row.key}`) }))}
                        language={locale}
                        t={t}
                    />
                    <AdminUsageTable
                        caption={t('adminUsageTopWriters')}
                        head={t('adminUsageWriter')}
                        rows={shown.topWriters.map((writer) => ({
                            ...writer,
                            key: String(writer.id),
                            name: (
                                <>
                                    <Link
                                        to={`${getPathForView('adminAiAccess')}?writer=${writer.id}`}
                                        aria-label={t('adminUsageManageAccess', { username: writer.username })}
                                    >
                                        {writer.username}
                                    </Link>{' '}
                                    <span className="admin-meta">#{writer.id}</span>
                                    {writer.aiDisabled && <span className="admin-badge off">{t('adminUsageAiOff')}</span>}
                                </>
                            ),
                        }))}
                        language={locale}
                        t={t}
                    />
                    {notRecorded > 0 && (
                        <p className="admin-meta">{pluralPhrase(t, 'adminUsageNotRecordedShare', notRecorded, locale)}</p>
                    )}
                    <p className="admin-meta">{t('adminUsageRecorded')}</p>
                </>
            )}
        </section>
    );
}

export default AdminAiUsagePage;

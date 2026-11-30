import type { ReactNode } from 'react';

import type { TranslationFunction } from '../../types';
import { formatNumber, formatUsd } from '../../utils/numberFormat';
import type { Language } from '../../utils/translations';

interface UsageRow {
    readonly key: string;
    readonly name: ReactNode;
    readonly requests: number;
    readonly totalTokens: number;
    readonly cost: number;
}

interface AdminUsageTableProps {
    readonly caption: string;
    /** The heading of the first column: what each row is. */
    readonly head: string;
    readonly rows: readonly UsageRow[];
    readonly language: Language;
    readonly t: TranslationFunction;
}

/** One breakdown of the AI usage report: a row per model, key or writer, with calls, tokens and cost. */
function AdminUsageTable({ caption, head, rows, language, t }: AdminUsageTableProps) {
    if (rows.length === 0) return null;
    return (
        <div className="admin-table-wrap">
            <table className="admin-table">
                <caption>{caption}</caption>
                <thead>
                    <tr>
                        <th scope="col">{head}</th>
                        <th scope="col">{t('adminUsageRequests')}</th>
                        <th scope="col">{t('adminUsageTokens')}</th>
                        <th scope="col">{t('adminUsageCost')}</th>
                    </tr>
                </thead>
                <tbody>
                    {rows.map((row) => (
                        <tr key={row.key}>
                            <th scope="row">{row.name}</th>
                            <td>{formatNumber(row.requests, language)}</td>
                            <td>{formatNumber(row.totalTokens, language)}</td>
                            <td>{formatUsd(row.cost, language)}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

export default AdminUsageTable;

import type { ReactNode } from 'react';

import type { TranslationFunction } from '../../types';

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
    readonly numbers: Intl.NumberFormat;
    readonly money: Intl.NumberFormat;
    readonly t: TranslationFunction;
}

/** One breakdown of the AI usage report: a row per model, key or writer, with calls, tokens and cost. */
function AdminUsageTable({ caption, head, rows, numbers, money, t }: AdminUsageTableProps) {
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
                            <td>{numbers.format(row.requests)}</td>
                            <td>{numbers.format(row.totalTokens)}</td>
                            <td>{money.format(row.cost)}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

export default AdminUsageTable;

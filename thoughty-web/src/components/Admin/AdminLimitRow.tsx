import { useId, useState, type FormEvent } from 'react';

import type { AdminLimit } from '../../services/api';
import type { TranslationFunction } from '../../types';

interface AdminLimitRowProps {
    readonly limit: AdminLimit;
    readonly dates: Intl.DateTimeFormat;
    /** The value with its unit, such as "5 MB" or "20 an hour". */
    readonly format: (value: number) => string;
    readonly onSave: (value: number) => Promise<string | null>;
    readonly onReset: () => Promise<string | null>;
    readonly t: TranslationFunction;
}

/** One limit: what it holds, the value in effect, its default and bounds, and a field to set it or a reset. */
function AdminLimitRow({ limit, dates, format, onSave, onReset, t }: AdminLimitRowProps) {
    const id = useId();
    const [value, setValue] = useState('');
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);
    const name = t(`adminLimit_${limit.key}`);

    const run = async (action: () => Promise<string | null>) => {
        setBusy(true);
        const failure = await action();
        setBusy(false);
        setError(failure ? t(failure) : '');
        if (!failure) setValue('');
    };

    const submit = (event: FormEvent) => {
        event.preventDefault();
        if (busy) return;
        const wanted = Number(value);
        if (!/^\d+$/.test(value.trim()) || wanted < limit.min || wanted > limit.max) {
            setError(t('adminLimitOutOfBounds', { min: limit.min, max: limit.max }));
            return;
        }
        void run(() => onSave(wanted));
    };

    return (
        <li className="admin-limit" aria-labelledby={`${id}-name`}>
            <h3 id={`${id}-name`}>{name}</h3>
            <p className="admin-meta">
                {t('adminLimitFacts', { value: format(limit.value), default: format(limit.default), min: format(limit.min), max: format(limit.max) })}
                {limit.overridden && limit.updatedAt && ' '}
                {limit.overridden && limit.updatedAt && (limit.updatedBy
                    ? t('adminLimitChangedBy', { date: dates.format(new Date(limit.updatedAt)), admin: limit.updatedBy })
                    : t('adminLimitChangedByGone', { date: dates.format(new Date(limit.updatedAt)) }))}
            </p>
            <form className="admin-inline" onSubmit={submit} noValidate>
                <label className="sr-only" htmlFor={`${id}-value`}>{t('adminLimitValueLabel', { limit: name })}</label>
                <input
                    id={`${id}-value`}
                    type="number"
                    inputMode="numeric"
                    min={limit.min}
                    max={limit.max}
                    step={1}
                    value={value}
                    placeholder={String(limit.value)}
                    aria-invalid={error ? true : undefined}
                    aria-describedby={error ? `${id}-error` : undefined}
                    onChange={(event) => {
                        setValue(event.target.value);
                        setError('');
                    }}
                />
                <button type="submit" className="admin-primary" aria-disabled={busy}>{t('adminLimitSave')}</button>
                {limit.overridden && (
                    <button type="button" className="admin-secondary" aria-disabled={busy} onClick={() => { if (!busy) void run(onReset); }}>
                        {t('adminLimitReset')}
                    </button>
                )}
            </form>
            {error && <p id={`${id}-error`} className="admin-error" role="alert">{error}</p>}
        </li>
    );
}

export default AdminLimitRow;

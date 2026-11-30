import { useId, useState, type FormEvent } from 'react';

import type { AiTaskModel } from '../../services/api';
import type { TranslationFunction } from '../../types';
import { AI_MODEL_ID_PATTERN } from './adminShared';

interface AdminAiModelRowProps {
    readonly task: AiTaskModel;
    readonly dates: Intl.DateTimeFormat;
    readonly onSave: (model: string) => Promise<string | null>;
    readonly onClear: () => Promise<string | null>;
    readonly t: TranslationFunction;
}

/** Where the model in effect comes from: the admin's override, the environment variable or the built-in model. */
function sourceLabel(task: AiTaskModel, t: TranslationFunction): string {
    return t(`adminModelSource_${task.source}`, { variable: task.environmentVariable ?? '' });
}

/**
 * One AI task on Admin › AI models: what it is used for, the model in effect and where it comes from, and a field to
 * set the override (checked by its form only) or a button to clear it.
 */
function AdminAiModelRow({ task, dates, onSave, onClear, t }: AdminAiModelRowProps) {
    const [model, setModel] = useState('');
    const [error, setError] = useState('');
    const [saving, setSaving] = useState(false);
    const id = useId();
    const name = t(`adminAiTask_${task.task}`);
    const override = task.override;

    const run = async (action: () => Promise<string | null>) => {
        setSaving(true);
        const failure = await action();
        setSaving(false);
        if (failure) setError(t(failure));
        else setModel('');
    };

    const submit = async (event: FormEvent) => {
        event.preventDefault();
        if (saving) return;
        const value = model.trim();
        if (!AI_MODEL_ID_PATTERN.test(value)) {
            setError(t('adminModelInvalid'));
            return;
        }
        await run(() => onSave(value));
    };

    return (
        <li className="admin-card admin-model" aria-labelledby={`${id}-name`}>
            <div className="admin-model-heading">
                <h2 id={`${id}-name`}>{name}</h2>
                <span className={`admin-badge ${task.source}`}>{sourceLabel(task, t)}</span>
            </div>
            <p className="admin-meta">{t(`adminAiTaskUses_${task.task}`)}</p>
            <p className="admin-model-effect">
                {t('adminModelInEffect')} <code>{task.model}</code>
            </p>
            {override && (
                <p className="admin-meta">
                    {override.updatedBy
                        ? t('adminModelOverrideBy', { admin: override.updatedBy, date: dates.format(new Date(override.updatedAt)) })
                        : t('adminModelOverrideByGone', { date: dates.format(new Date(override.updatedAt)) })}{' '}
                    {t('adminModelWithout', { model: task.environmentModel })}
                </p>
            )}
            <p className="admin-meta">{t(task.writerChoice ? 'adminModelWriterChoice' : 'adminModelOperatorOnly')}</p>
            <form className="admin-model-form" onSubmit={(event) => void submit(event)} noValidate>
                <label className="admin-field" htmlFor={`${id}-model`}>{t('adminModelLabel', { task: name })}</label>
                <div className="admin-inline">
                    <input
                        id={`${id}-model`}
                        value={model}
                        placeholder={task.model}
                        spellCheck={false}
                        autoComplete="off"
                        maxLength={200}
                        aria-invalid={error ? true : undefined}
                        aria-describedby={error ? `${id}-hint ${id}-error` : `${id}-hint`}
                        onChange={(event) => {
                            setModel(event.target.value);
                            setError('');
                        }}
                    />
                    <button type="submit" className="admin-primary" aria-disabled={saving}>{t('adminModelSave')}</button>
                    {override && (
                        <button type="button" className="admin-secondary" aria-disabled={saving} onClick={() => { if (!saving) void run(onClear); }}>
                            {t('adminModelClear')}
                        </button>
                    )}
                </div>
                <p id={`${id}-hint`} className="admin-meta">{t('adminModelHint')}</p>
                {error && <p id={`${id}-error`} className="admin-error" role="alert">{error}</p>}
            </form>
        </li>
    );
}

export default AdminAiModelRow;

import { useId, useState, type FormEvent } from 'react';

import type { ModerationCase, ModerationDecision } from '../../services/api';
import type { TranslationFunction } from '../../types';
import { buildDecision, today, type DecisionDraft, type HideChoice } from './moderationDecision';
import { REPORT_REASON_LABELS, REPORT_REASONS, type ReportReason } from './reportReasons';

interface ModerationDecisionFormProps {
    readonly entryCase: ModerationCase;
    readonly onDecide: (decision: ModerationDecision) => Promise<string | null>;
    readonly t: TranslationFunction;
}

/**
 * The admin's decision on one reported entry: dismiss the reports, or uphold them with the actions chosen each time
 * (ask for the entry to be made private by a date, hide or remove it, remove the AI chat shared under it when a report
 * is about it, suspend the writer from sharing until a date, or ban them from sharing for good) and the reason the
 * writer is told.
 */
function ModerationDecisionForm({ entryCase, onDecide, t }: ModerationDecisionFormProps) {
    const [draft, setDraft] = useState<DecisionDraft>({
        outcome: 'uphold',
        reason: (entryCase.reasons[0]?.reason ?? 'other'),
        askPrivate: false,
        privateBy: '',
        hide: '',
        suspend: false,
        suspendUntil: '',
        ban: false,
        removeAiChat: false,
    });
    const [error, setError] = useState('');
    const [saving, setSaving] = useState(false);
    const id = useId();
    const errorId = `${id}-error`;
    const change = (patch: Partial<DecisionDraft>) => {
        setDraft((current) => ({ ...current, ...patch }));
        setError('');
    };
    const upholding = draft.outcome === 'uphold';

    const submit = async (event: FormEvent) => {
        event.preventDefault();
        if (saving) return;
        const decision = buildDecision(draft);
        if (typeof decision === 'string') {
            setError(t(decision));
            return;
        }
        setSaving(true);
        const failure = await onDecide(decision);
        setSaving(false);
        if (failure) setError(t(failure));
    };

    return (
        <form className="moderation-decision" onSubmit={(event) => void submit(event)} noValidate aria-describedby={error ? errorId : undefined}>
            <fieldset>
                <legend>{t('moderationDecisionLegend')}</legend>
                <label className="moderation-choice">
                    <input type="radio" name={`${id}-outcome`} checked={upholding} onChange={() => change({ outcome: 'uphold' })} />
                    {t('moderationUphold')}
                </label>
                <label className="moderation-choice">
                    <input type="radio" name={`${id}-outcome`} checked={!upholding} onChange={() => change({ outcome: 'dismiss' })} />
                    {t('moderationDismiss')}
                </label>
            </fieldset>
            {upholding && (
                <>
                    <label className="moderation-field">
                        <span>{t('moderationReasonLabel')}</span>
                        <select value={draft.reason} onChange={(event) => change({ reason: event.target.value as ReportReason })}>
                            {REPORT_REASONS.map((reason) => (
                                <option key={reason} value={reason}>{t(REPORT_REASON_LABELS[reason])}</option>
                            ))}
                        </select>
                    </label>
                    <fieldset>
                        <legend>{t('moderationActionsLegend')}</legend>
                        <div className="moderation-action">
                            <label className="moderation-choice">
                                <input type="checkbox" checked={draft.askPrivate} onChange={(event) => change({ askPrivate: event.target.checked })} />
                                {t('moderationActionPrivate')}
                            </label>
                            {draft.askPrivate && (
                                <label className="moderation-field">
                                    <span>{t('moderationActionPrivateBy')}</span>
                                    <input type="date" min={today()} value={draft.privateBy} onChange={(event) => change({ privateBy: event.target.value })} />
                                </label>
                            )}
                        </div>
                        <label className="moderation-field">
                            <span>{t('moderationHideLabel')}</span>
                            <select value={draft.hide} onChange={(event) => change({ hide: event.target.value as HideChoice })}>
                                <option value="">{t('moderationHideNone')}</option>
                                <option value="hidden">{t('moderationHideHidden')}</option>
                                <option value="removed">{t('moderationHideRemoved')}</option>
                            </select>
                        </label>
                        {entryCase.aiChat?.messages && (
                            <label className="moderation-choice">
                                <input type="checkbox" checked={draft.removeAiChat} onChange={(event) => change({ removeAiChat: event.target.checked })} />
                                {t('moderationRemoveAiChat')}
                            </label>
                        )}
                        <div className="moderation-action">
                            <label className="moderation-choice">
                                <input type="checkbox" checked={draft.suspend} onChange={(event) => change({ suspend: event.target.checked })} />
                                {t('moderationActionSuspend')}
                            </label>
                            {draft.suspend && (
                                <label className="moderation-field">
                                    <span>{t('moderationActionSuspendUntil')}</span>
                                    <input type="date" min={today()} value={draft.suspendUntil} onChange={(event) => change({ suspendUntil: event.target.value })} />
                                </label>
                            )}
                        </div>
                        <label className="moderation-choice">
                            <input type="checkbox" checked={draft.ban} onChange={(event) => change({ ban: event.target.checked })} />
                            {t('moderationActionBan')}
                        </label>
                    </fieldset>
                </>
            )}
            {error && <p id={errorId} className="moderation-error" role="alert">{error}</p>}
            <button type="submit" className="moderation-submit" aria-disabled={saving}>
                {saving ? t('moderationSaving') : t(upholding ? 'moderationSubmitUphold' : 'moderationSubmitDismiss')}
            </button>
        </form>
    );
}

export default ModerationDecisionForm;

import { useEffect, useId, useRef, useState, type FormEvent } from 'react';

import type { RestrictedWriter } from '../../services/api';
import type { TranslationFunction } from '../../types';
import type { Language } from '../../utils/translations';
import { formatCardDate } from '../ShareImageCard/shareCardLayout';
import { REPORT_REASON_LABELS } from './reportReasons';

/** How long the admin's note on a lift may be (`LiftRestrictionDto`). */
export const LIFT_NOTE_MAX_LENGTH = 500;

interface RestrictedWriterItemProps {
    readonly writer: RestrictedWriter;
    readonly language: Language;
    readonly onLift: (note: string) => Promise<string | null>;
    readonly t: TranslationFunction;
}

/** The decision a restriction came from: when, on which entry (its title, its day, or deleted), and why. */
function caseLine(writer: RestrictedWriter, language: Language, dates: Intl.DateTimeFormat, t: TranslationFunction): string {
    const decision = writer.restrictionCase;
    if (!decision) return t('moderationRestrictedNoCase');
    let entry = t('moderationRestrictedCaseDeleted');
    if (decision.entryTitle) entry = t('notificationEntryTitle', { title: decision.entryTitle });
    else if (decision.entryDate) entry = t('moderationRestrictedCaseEntry', { date: formatCardDate(decision.entryDate, language) });
    const line = t(`moderationRestrictedCase_${decision.action}`, { date: dates.format(new Date(decision.decidedAt)), entry });
    return decision.reason
        ? `${line} ${t('notificationModerationReason', { reason: t(REPORT_REASON_LABELS[decision.reason]) })}`
        : line;
}

/**
 * One writer moderation keeps from sharing: what restriction, until when, the decision behind it, and **Lift
 * restriction**, which asks for the note the audit log keeps before it lifts.
 */
function RestrictedWriterItem({ writer, language, onLift, t }: RestrictedWriterItemProps) {
    const [open, setOpen] = useState(false);
    const [note, setNote] = useState('');
    const [error, setError] = useState('');
    const [saving, setSaving] = useState(false);
    const noteRef = useRef<HTMLTextAreaElement>(null);
    const id = useId();
    const headingId = `${id}-heading`;
    const hintId = `${id}-hint`;
    const errorId = `${id}-error`;
    const dates = new Intl.DateTimeFormat(language, { dateStyle: 'medium', timeStyle: 'short' });

    useEffect(() => {
        if (open) noteRef.current?.focus();
    }, [open]);

    const submit = async (event: FormEvent) => {
        event.preventDefault();
        if (saving) return;
        if (!note.trim()) {
            setError(t('moderationLiftNoteRequired'));
            noteRef.current?.focus();
            return;
        }
        setSaving(true);
        const failure = await onLift(note.trim());
        setSaving(false);
        if (failure) setError(t(failure));
    };

    return (
        <li className="moderation-restricted-writer" aria-labelledby={headingId}>
            <h3 id={headingId}>{writer.username}</h3>
            <ul className="moderation-tags">
                {writer.sharingBannedAt && (
                    <li>{t('moderationRestrictedBanned', { date: dates.format(new Date(writer.sharingBannedAt)) })}</li>
                )}
                {writer.sharingSuspendedUntil && (
                    <li>{t('moderationWriterSuspended', { date: dates.format(new Date(writer.sharingSuspendedUntil)) })}</li>
                )}
            </ul>
            <p className="moderation-meta">{caseLine(writer, language, dates, t)}</p>
            {open ? (
                <form className="moderation-lift" onSubmit={(event) => void submit(event)} noValidate>
                    <label className="moderation-field moderation-lift-note">
                        <span>{t('moderationLiftNoteLabel')}</span>
                        <textarea
                            ref={noteRef}
                            value={note}
                            rows={3}
                            maxLength={LIFT_NOTE_MAX_LENGTH}
                            required
                            aria-invalid={error ? true : undefined}
                            aria-describedby={error ? `${hintId} ${errorId}` : hintId}
                            onChange={(event) => {
                                setNote(event.target.value);
                                setError('');
                            }}
                        />
                    </label>
                    <p id={hintId} className="moderation-meta">{t('moderationLiftHint', { username: writer.username })}</p>
                    {error && <p id={errorId} className="moderation-error" role="alert">{error}</p>}
                    <div className="moderation-lift-actions">
                        <button type="submit" className="moderation-submit" aria-disabled={saving}>
                            {saving ? t('moderationSaving') : t('moderationLift')}
                        </button>
                        <button type="button" className="moderation-cancel" onClick={() => { setOpen(false); setNote(''); setError(''); }}>
                            {t('cancel')}
                        </button>
                    </div>
                </form>
            ) : (
                <button type="button" className="moderation-submit" onClick={() => setOpen(true)}>
                    {t('moderationLift')}
                </button>
            )}
        </li>
    );
}

export default RestrictedWriterItem;

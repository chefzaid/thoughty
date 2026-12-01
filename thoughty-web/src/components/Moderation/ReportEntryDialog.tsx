import { useId, useRef, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';

import { useAuthenticatedService } from '../../hooks/useAuthenticatedService';
import { useDialogFocus } from '../../hooks/useDialogFocus';
import { createModerationService } from '../../services/api';
import type { TranslationFunction } from '../../types';
import { mutedTextClass } from '../../utils/tintedText';
import SupportResourceList from '../SupportResources/SupportResourceList';
import { REPORT_REASON_LABELS, REPORT_REASONS, type ReportReason } from './reportReasons';

/** The API's limit on a reporter's note (`REPORT_NOTE_MAX_LENGTH`). */
export const REPORT_NOTE_MAX_LENGTH = 500;

interface ReportEntryDialogProps {
    readonly entryId: number;
    readonly username: string;
    /** What is reported: the entry (the default), or the AI chat its writer shared under it. */
    readonly subject?: 'entry' | 'aiChat';
    readonly isDark: boolean;
    readonly onClose: () => void;
    readonly t: TranslationFunction;
}

/**
 * **Report this entry** from a writer's menu in the feed (or **Report this AI chat** from the chat a writer shared
 * under it): a reason from the list and an optional note for the admin, sent once. The writer is never told who reported. Once sent it thanks the reader, and for self-harm lists the
 * support lines.
 */
export default function ReportEntryDialog({ entryId, username, subject = 'entry', isDark, onClose, t }: ReportEntryDialogProps) {
    const service = useAuthenticatedService(createModerationService);
    const [reason, setReason] = useState<ReportReason | null>(null);
    const [note, setNote] = useState('');
    const [error, setError] = useState('');
    const [sending, setSending] = useState(false);
    const [sent, setSent] = useState<ReportReason | null>(null);
    const dialogRef = useRef<HTMLFormElement>(null);
    const firstRef = useRef<HTMLInputElement>(null);
    const titleId = useId();
    const introId = useId();
    const noteId = useId();
    const noteHintId = useId();
    const errorId = useId();

    useDialogFocus({ isOpen: true, dialogRef, initialFocusRef: firstRef, onClose });

    const submit = async (event: FormEvent) => {
        event.preventDefault();
        if (sent) {
            onClose();
            return;
        }
        if (sending) return;
        if (!reason) {
            setError(t('reportChooseReason'));
            return;
        }
        setSending(true);
        setError('');
        const result = await service.report(entryId, { reason, note: note.trim() || null }, subject);
        setSending(false);
        if (!result.data) {
            setError(t(result.error ?? 'reportError'));
            return;
        }
        setSent(reason);
    };

    const panelClass = isDark ? 'border-gray-700 bg-gray-800 text-gray-100' : 'border-gray-200 bg-white text-gray-900';
    const lineClass = isDark ? 'border-gray-700' : 'border-gray-200';
    const secondaryButtonClass = isDark ? 'border-gray-600 text-gray-200 hover:bg-gray-700' : 'border-gray-300 text-gray-700 hover:bg-gray-100';
    const fieldClass = isDark ? 'border-gray-600 bg-gray-900' : 'border-gray-300 bg-white';
    const errorClass = isDark ? 'text-red-300' : 'text-red-700';
    const linkClass = `font-semibold underline underline-offset-2 ${isDark ? 'text-sky-300' : 'text-sky-800'}`;

    // Portaled to the body, so no transformed ancestor in the feed confines the overlay.
    return createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop: a pointer target only; keyboard users close with Escape or Cancel. */}
            <button type="button" className="absolute inset-0 cursor-default bg-black/60" onClick={onClose} aria-hidden="true" tabIndex={-1} />
            <form
                ref={dialogRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
                aria-describedby={introId}
                onSubmit={(event) => void submit(event)}
                noValidate
                className={`relative z-10 m-0 flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden rounded-lg border p-0 shadow-2xl ${panelClass}`}
            >
                <header className={`border-b px-5 py-4 ${lineClass}`}>
                    <h3 id={titleId} className="text-lg font-semibold">
                        {sent ? t('reportSentTitle') : t(subject === 'aiChat' ? 'reportAiChatTitle' : 'reportEntryTitle', { username })}
                    </h3>
                    <p id={introId} className={`mt-2 text-sm ${mutedTextClass(isDark)}`} role={sent ? 'status' : undefined}>
                        {sent ? t('reportSent') : t('reportEntryIntro', { username })}
                    </p>
                </header>
                <div className="space-y-3 overflow-y-auto px-5 py-4 text-sm">
                    {sent === 'self_harm' && (
                        <section aria-label={t('supportTitle')} data-testid="report-support-resources">
                            <p>{t('reportSelfHarmIntro')}</p>
                            <SupportResourceList t={t} className="mt-2 space-y-1" linkClassName={linkClass} />
                        </section>
                    )}
                    {!sent && (
                        <>
                            <fieldset aria-describedby={error && !reason ? errorId : undefined}>
                                <legend className="mb-2 font-medium">{t('reportReasonLegend')}</legend>
                                <div className="space-y-1">
                                    {REPORT_REASONS.map((option, index) => (
                                        <label key={option} className="flex items-center gap-2">
                                            <input
                                                ref={index === 0 ? firstRef : undefined}
                                                type="radio"
                                                name="report-reason"
                                                value={option}
                                                checked={reason === option}
                                                onChange={() => {
                                                    setReason(option);
                                                    setError('');
                                                }}
                                            />
                                            {t(REPORT_REASON_LABELS[option])}
                                        </label>
                                    ))}
                                </div>
                            </fieldset>
                            <div className="space-y-1">
                                <label htmlFor={noteId} className="block font-medium">{t('reportNoteLabel')}</label>
                                <textarea
                                    id={noteId}
                                    value={note}
                                    rows={3}
                                    maxLength={REPORT_NOTE_MAX_LENGTH}
                                    aria-describedby={noteHintId}
                                    onChange={(event) => setNote(event.target.value)}
                                    className={`w-full rounded-lg border px-3 py-2 ${fieldClass}`}
                                />
                                <p id={noteHintId} className={mutedTextClass(isDark)}>{t('reportNoteHint')}</p>
                            </div>
                            {error && <p id={errorId} role="alert" className={errorClass}>{error}</p>}
                        </>
                    )}
                </div>
                <footer className={`flex justify-end gap-3 border-t px-5 py-4 ${lineClass}`}>
                    {!sent && (
                        <button
                            type="button"
                            onClick={onClose}
                            className={`rounded border px-4 py-2 text-sm transition-colors ${secondaryButtonClass}`}
                        >
                            {t('cancel')}
                        </button>
                    )}
                    <button
                        type="submit"
                        aria-disabled={sending}
                        className="rounded bg-sky-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-sky-800 aria-disabled:cursor-wait aria-disabled:opacity-60"
                    >
                        {sent ? t('close') : sending ? t('reportSending') : t('reportSend')}
                    </button>
                </footer>
            </form>
        </div>,
        document.body,
    );
}

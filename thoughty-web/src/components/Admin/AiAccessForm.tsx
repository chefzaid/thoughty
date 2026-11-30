import { useEffect, useId, useRef, useState, type FormEvent } from 'react';

import type { TranslationFunction } from '../../types';
import { AI_ACCESS_NOTE_MAX_LENGTH } from './adminShared';

interface AiAccessFormProps {
    readonly username: string;
    /** true to turn AI back on, false to turn it off. */
    readonly enable: boolean;
    /** Changes it with the note; the translation key of what went wrong, or null. */
    readonly onSubmit: (note: string) => Promise<string | null>;
    readonly t: TranslationFunction;
}

/**
 * Turning AI off for a writer, or back on: a button that opens the note the admin log keeps (required), then sends
 * it. The writer is told of the change, never of the note.
 */
function AiAccessForm({ username, enable, onSubmit, t }: AiAccessFormProps) {
    const [open, setOpen] = useState(false);
    const [note, setNote] = useState('');
    const [error, setError] = useState('');
    const [saving, setSaving] = useState(false);
    const noteRef = useRef<HTMLTextAreaElement>(null);
    const id = useId();
    const action = t(enable ? 'adminAccessTurnOn' : 'adminAccessTurnOff');

    useEffect(() => {
        if (open) noteRef.current?.focus();
    }, [open]);

    const submit = async (event: FormEvent) => {
        event.preventDefault();
        if (saving) return;
        if (!note.trim()) {
            setError(t('adminAccessNoteRequired'));
            noteRef.current?.focus();
            return;
        }
        setSaving(true);
        const failure = await onSubmit(note.trim());
        setSaving(false);
        if (failure) setError(t(failure));
    };

    if (!open) {
        return (
            <button type="button" className={enable ? 'admin-primary' : 'admin-danger'} onClick={() => setOpen(true)}>
                {action}
            </button>
        );
    }
    return (
        <form className="admin-access-form" onSubmit={(event) => void submit(event)} noValidate>
            <label className="admin-field" htmlFor={`${id}-note`}>{t('adminAccessNoteLabel')}</label>
            <textarea
                id={`${id}-note`}
                ref={noteRef}
                value={note}
                rows={3}
                maxLength={AI_ACCESS_NOTE_MAX_LENGTH}
                required
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? `${id}-hint ${id}-error` : `${id}-hint`}
                onChange={(event) => {
                    setNote(event.target.value);
                    setError('');
                }}
            />
            <p id={`${id}-hint`} className="admin-meta">{t('adminAccessNoteHint', { username })}</p>
            {error && <p id={`${id}-error`} className="admin-error" role="alert">{error}</p>}
            <div className="admin-inline">
                <button type="submit" className={enable ? 'admin-primary' : 'admin-danger'} aria-disabled={saving}>
                    {saving ? t('moderationSaving') : action}
                </button>
                <button type="button" className="admin-secondary" onClick={() => { setOpen(false); setNote(''); setError(''); }}>
                    {t('cancel')}
                </button>
            </div>
        </form>
    );
}

export default AiAccessForm;

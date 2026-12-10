import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { createPortal } from 'react-dom';

import { useAutoGrowTextarea } from '../../hooks/useAutoGrowTextarea';
import { useDialogFocus } from '../../hooks/useDialogFocus';
import { useFeatureFlag } from '../FeatureFlags/featureFlags';
import LifeQuickCapture, { type LifeQuickCaptureMode } from '../Life/LifeQuickCapture';
import type { TranslationFunction } from '../../types';
import { mutedTextClass } from '../../utils/tintedText';
import { isModalDialogOpen, isQuickCaptureShortcut } from './quickCaptureShortcut';
import type { QuickCaptureState } from './useQuickCapture';

interface QuickCaptureDialogProps {
    readonly quickCapture: QuickCaptureState;
    readonly theme?: 'light' | 'dark';
    /** The writer has Life tracking on: quick capture can also log a metric's value or a log item. */
    readonly lifeTracking?: boolean;
    readonly language?: string;
    readonly t: TranslationFunction;
}

type CaptureMode = 'note' | LifeQuickCaptureMode;
const CAPTURE_MODES: readonly CaptureMode[] = ['note', 'value', 'item'];

/** Ctrl+Enter (Cmd+Enter on a Mac) saves; Enter alone starts a new line. */
export const QUICK_CAPTURE_SAVE_KEYSHORTCUTS = 'Control+Enter Meta+Enter';

/**
 * The quick capture box and its shortcut. The shortcut opens it from anywhere in the signed-in app, also
 * while typing, but not over focus mode or another dialog. It is a modal dialog: focus starts in its one
 * labelled field, a short note a few lines tall that grows with its text up to a cap and then scrolls,
 * Tab stays inside, Enter adds a line, Save or Ctrl+Enter saves, Escape closes it and focus goes back to
 * where it was. With Life tracking on, **Value** and **Log item** log a metric's value or a log item instead
 * (`LifeQuickCapture`); each opening starts on the note.
 */
function QuickCaptureDialog({ quickCapture, theme, lifeTracking = false, language, t }: QuickCaptureDialogProps) {
    const { isOpen, open, close, text, setText, saving, error, save, openInFull, done } = quickCapture;
    const lifeOn = useFeatureFlag('lifeErp') && lifeTracking;
    const [mode, setMode] = useState<CaptureMode>('note');
    const dialogRef = useRef<HTMLDivElement>(null);
    const { ref: inputRef } = useAutoGrowTextarea(text, isOpen);
    const titleId = useId();
    const descriptionId = useId();
    const inputId = useId();
    const keysHintId = useId();
    const errorId = useId();
    const isLight = theme === 'light';

    useDialogFocus({ isOpen, dialogRef, initialFocusRef: inputRef, onClose: close });

    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent): void => {
            if (!isQuickCaptureShortcut(event)) {
                return;
            }
            if (isOpen) {
                event.preventDefault();
                inputRef.current?.focus();
                return;
            }
            if (event.defaultPrevented || isModalDialogOpen()) {
                return;
            }
            event.preventDefault();
            if (!event.repeat) {
                open();
            }
        };

        document.addEventListener('keydown', handleKeyDown);
        return () => document.removeEventListener('keydown', handleKeyDown);
    }, [inputRef, isOpen, open]);

    // Closed, it goes back to the note, so the next opening starts there with its field focused
    useEffect(() => {
        if (!isOpen) {
            setMode('note');
        }
    }, [isOpen]);

    // A failed save hands the field back, with its text, for another try
    useEffect(() => {
        if (error) {
            inputRef.current?.focus();
        }
    }, [error, inputRef]);

    if (!isOpen) {
        return null;
    }

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        void save();
    };

    const handleFieldKeyDown = (event: ReactKeyboardEvent<HTMLTextAreaElement>) => {
        if (event.key === 'Enter' && (event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey) {
            event.preventDefault();
            void save();
        }
    };

    const secondaryButton = `px-4 py-2 rounded-lg font-medium transition-colors ${
        isLight ? 'bg-gray-100 hover:bg-gray-200 text-gray-700' : 'bg-gray-700 hover:bg-gray-600 text-gray-200'
    }`;

    return createPortal(
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-[15vh]">
            {/* Backdrop: a pointer target only; keyboard users close with Escape or the Cancel button. */}
            <button
                type="button"
                className="absolute inset-0 bg-black/50 backdrop-blur-sm cursor-default"
                onClick={close}
                aria-hidden="true"
                tabIndex={-1}
            />
            <div
                ref={dialogRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
                aria-describedby={descriptionId}
                className={`relative z-10 w-full max-w-lg mx-4 p-5 rounded-xl shadow-2xl border ${
                    isLight ? 'bg-white border-gray-200' : 'bg-gray-800 border-gray-700'
                }`}
            >
                <h2 id={titleId} className={`text-lg font-semibold ${isLight ? 'text-gray-900' : 'text-gray-100'}`}>
                    {t('quickCapture')}
                </h2>
                <p id={descriptionId} className={`mt-1 mb-4 text-sm ${isLight ? 'text-gray-600' : 'text-gray-300'}`}>
                    {t('quickCaptureDescription')}
                </p>
                {lifeOn && (
                    <fieldset className="mb-4">
                        <legend className={`mb-1 text-sm font-medium ${isLight ? 'text-gray-700' : 'text-gray-200'}`}>{t('quickCaptureWhat')}</legend>
                        <div className="flex flex-wrap gap-x-5 gap-y-2">
                            {CAPTURE_MODES.map((each) => (
                                <label key={each} className={`inline-flex items-center gap-2 text-sm ${isLight ? 'text-gray-800' : 'text-gray-100'}`}>
                                    <input type="radio" name={`${titleId}-mode`} value={each} checked={mode === each} onChange={() => setMode(each)} />
                                    {t(`quickCaptureMode_${each}`)}
                                </label>
                            ))}
                        </div>
                    </fieldset>
                )}
                {lifeOn && mode !== 'note' && (
                    <LifeQuickCapture key={mode} mode={mode} isLight={isLight} secondaryButton={secondaryButton} onCancel={close} onDone={done} language={language} t={t} />
                )}
                {(!lifeOn || mode === 'note') && (
                    <form noValidate onSubmit={handleSubmit}>
                        <label htmlFor={inputId} className={`block mb-1 text-sm font-medium ${isLight ? 'text-gray-700' : 'text-gray-200'}`}>
                            {t('whatsOnYourMind')}
                        </label>
                        <textarea
                            ref={inputRef}
                            id={inputId}
                            rows={3}
                            value={text}
                            onChange={(event) => setText(event.target.value)}
                            onKeyDown={handleFieldKeyDown}
                            aria-invalid={error !== ''}
                            aria-describedby={error ? `${errorId} ${keysHintId}` : keysHintId}
                            aria-keyshortcuts={QUICK_CAPTURE_SAVE_KEYSHORTCUTS}
                            autoComplete="off"
                            className={`privacy-text block w-full max-h-60 overflow-y-auto resize-none border rounded-lg px-3 py-2 focus:ring-1 focus:ring-blue-500 outline-none ${
                                isLight ? 'bg-gray-50 border-gray-300 text-gray-900' : 'bg-gray-900 border-gray-600 text-gray-100'
                            } ${error ? 'border-red-500' : ''}`}
                        />
                        <p id={keysHintId} className={`mt-1 text-xs ${mutedTextClass(!isLight)}`}>
                            {t('quickCaptureKeysHint')}
                        </p>
                        {error && (
                            <p id={errorId} role="alert" className={`mt-2 text-sm ${isLight ? 'text-red-700' : 'text-red-300'}`}>
                                {t(error)}
                            </p>
                        )}
                        <div className="mt-5 flex flex-wrap justify-end gap-3">
                            <button type="button" onClick={close} className={secondaryButton}>
                                {t('cancel')}
                            </button>
                            <button type="button" onClick={openInFull} className={secondaryButton}>
                                {t('quickCaptureOpenInFull')}
                            </button>
                            <button
                                type="submit"
                                disabled={saving}
                                className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg font-medium transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                            >
                                {saving ? t('quickCaptureSaving') : t('save')}
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </div>,
        document.body,
    );
}

export default QuickCaptureDialog;

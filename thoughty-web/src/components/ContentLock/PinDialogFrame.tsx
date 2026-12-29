import { useId, type FormEvent, type ReactNode, type RefObject } from 'react';
import { mutedTextClass } from '../../utils/tintedText';
import ModalDialog from '../ModalDialog/ModalDialog';
import { modalDividerClass, modalSecondaryButtonClass } from '../ModalDialog/modalClasses';

interface PinDialogFrameProps {
    readonly title: string;
    readonly description: string;
    readonly isDark: boolean;
    readonly submitLabel: string;
    readonly cancelLabel: string;
    readonly busy: boolean;
    readonly canSubmit: boolean;
    readonly initialFocusRef: RefObject<HTMLInputElement | null>;
    readonly onSubmit: () => void;
    readonly onClose: () => void;
    readonly children: ReactNode;
}

/** The modal form the PIN dialogs share: focus starts in the PIN field, Tab stays inside and Escape cancels. */
export default function PinDialogFrame({
    title, description, isDark, submitLabel, cancelLabel, busy, canSubmit, initialFocusRef, onSubmit, onClose, children,
}: PinDialogFrameProps) {
    const titleId = useId();
    const descriptionId = useId();

    const submit = (event: FormEvent) => {
        event.preventDefault();
        if (!busy && canSubmit) onSubmit();
    };
    const lineClass = modalDividerClass(isDark);

    return (
        <ModalDialog
            isDark={isDark}
            onClose={onClose}
            initialFocusRef={initialFocusRef}
            labelledBy={titleId}
            describedBy={descriptionId}
            maxWidthClass="max-w-sm"
            zIndexClass="z-[60]"
            onSubmit={submit}
        >
            <header className={`border-b px-5 py-4 ${lineClass}`}>
                <h3 id={titleId} className="flex items-center gap-2 text-lg font-semibold">
                    <span className="codicon codicon-lock" aria-hidden="true" />
                    {title}
                </h3>
                <p id={descriptionId} className={`mt-1 text-sm ${mutedTextClass(isDark)}`}>{description}</p>
            </header>
            <div className="space-y-4 px-5 py-4 text-sm">{children}</div>
            <footer className={`flex justify-end gap-2 border-t px-5 py-3 ${lineClass}`}>
                <button type="button" onClick={onClose} className={`rounded-lg border px-4 py-2 text-sm ${modalSecondaryButtonClass(isDark)}`}>
                    {cancelLabel}
                </button>
                <button
                    type="submit"
                    disabled={busy || !canSubmit}
                    className="rounded-lg bg-sky-700 px-4 py-2 text-sm font-medium text-white hover:bg-sky-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                    {submitLabel}
                </button>
            </footer>
        </ModalDialog>
    );
}

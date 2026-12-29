import { useRef, type FormEvent, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { useDialogFocus } from '../../hooks/useDialogFocus';

export interface ModalDialogProps {
  /** Whether the dialog is open. Defaults to `true` for dialogs that mount conditionally. */
  readonly isOpen?: boolean;
  readonly isDark: boolean;
  readonly onClose: () => void;
  /** Receives focus when the dialog opens. */
  readonly initialFocusRef: RefObject<HTMLElement | null>;
  /** Where focus returns after closing; defaults to whatever was focused before opening. */
  readonly returnFocusRef?: RefObject<HTMLElement | null>;
  readonly role?: 'dialog' | 'alertdialog';
  readonly labelledBy: string;
  readonly describedBy?: string;
  readonly busy?: boolean;
  /**
   * Visual shell:
   * - `'card'`: rounded-xl padded card with blurred backdrop (confirmations, compact prompts)
   * - `'sheet'`: structured flex column with overflow-hidden and crisp dark backdrop (header/body/footer sheets)
   */
  readonly variant?: 'card' | 'sheet';
  readonly maxWidthClass?: string;
  readonly zIndexClass?: string;
  readonly overlayClassName?: string;
  readonly panelClassName?: string;
  /** Optional ref to inspect the dialog surface element (e.g. checking active focus containment). */
  readonly dialogRef?: RefObject<HTMLElement | null>;
  /** Portals to `document.body` so transformed ancestors cannot trap or layer above the overlay. */
  readonly portal?: boolean;
  /** When provided, renders the dialog container as a `<form noValidate onSubmit={...}>`. */
  readonly onSubmit?: (event: FormEvent<HTMLFormElement>) => void;
  readonly children: ReactNode;
}

/**
 * Shared accessible modal dialog shell: backdrop dismissal, focus trap (`useDialogFocus`),
 * Escape closing, return focus, optional portal to `document.body`, and optional form root.
 */
export default function ModalDialog({
  isOpen = true,
  isDark,
  onClose,
  initialFocusRef,
  returnFocusRef,
  role = 'dialog',
  labelledBy,
  describedBy,
  busy,
  variant = 'sheet',
  maxWidthClass = 'max-w-md',
  zIndexClass = 'z-50',
  overlayClassName,
  panelClassName,
  dialogRef: externalDialogRef,
  portal = false,
  onSubmit,
  children,
}: ModalDialogProps) {
  const internalDialogRef = useRef<HTMLElement | null>(null);
  const dialogRef = externalDialogRef ?? internalDialogRef;

  useDialogFocus({ isOpen, dialogRef, initialFocusRef, onClose, returnFocusRef });

  if (!isOpen) return null;

  const isCard = variant === 'card';
  const baseOverlayClass = isCard
    ? `fixed inset-0 ${zIndexClass} flex items-center justify-center`
    : `fixed inset-0 ${zIndexClass} flex items-center justify-center p-4`;
  const overlayClass = overlayClassName ? `${baseOverlayClass} ${overlayClassName}` : baseOverlayClass;
  const backdropClass = isCard
    ? 'absolute inset-0 bg-black/50 backdrop-blur-sm cursor-default'
    : 'absolute inset-0 cursor-default bg-black/60';
  const themeClass = isDark
    ? 'border-gray-700 bg-gray-800 text-gray-100'
    : 'border-gray-200 bg-white text-gray-900';
  const basePanelClass = isCard
    ? `relative z-10 w-full ${maxWidthClass} mx-4 p-6 rounded-xl shadow-2xl border ${themeClass}`
    : `relative z-10 m-0 flex max-h-[90vh] w-full ${maxWidthClass} flex-col overflow-hidden rounded-lg border p-0 shadow-2xl ${themeClass}`;
  const fullPanelClass = panelClassName ? `${basePanelClass} ${panelClassName}` : basePanelClass;

  const sharedAria = {
    role,
    'aria-modal': true as const,
    'aria-labelledby': labelledBy,
    'aria-describedby': describedBy,
    'aria-busy': busy,
    className: fullPanelClass,
  };

  const assignRef = (node: HTMLElement | null) => {
    dialogRef.current = node;
  };

  const content = (
    <div className={overlayClass}>
      {/* Backdrop: a pointer target only; keyboard users close with Escape or the dialog's Close/Cancel button. */}
      <button
        type="button"
        className={backdropClass}
        onClick={onClose}
        aria-hidden="true"
        tabIndex={-1}
      />
      {onSubmit ? (
        <form ref={assignRef} onSubmit={onSubmit} noValidate {...sharedAria}>
          {children}
        </form>
      ) : (
        <div ref={assignRef} {...sharedAria}>
          {children}
        </div>
      )}
    </div>
  );

  return portal ? createPortal(content, document.body) : content;
}

import { useId, useRef } from 'react';
import type { TranslationFunction } from '../../utils/translations';
import ModalDialog from '../ModalDialog/ModalDialog';
import { modalCardCancelButtonClass } from '../ModalDialog/modalClasses';

interface ConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  /** Label of the confirming button; defaults to Delete. */
  confirmLabel?: string;
  theme?: 'light' | 'dark';
  t: TranslationFunction;
}

/**
 * Asks the reader to confirm an action in an alert dialog: focus starts on Cancel, Tab stays
 * inside, Escape cancels, and focus goes back to where it was when the dialog closes.
 */
const ConfirmModal = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel,
  theme = 'dark',
  t,
}: ConfirmModalProps) => {
  const cancelButtonRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const messageId = useId();
  const isDark = theme !== 'light';

  return (
    <ModalDialog
      isOpen={isOpen}
      isDark={isDark}
      onClose={onClose}
      initialFocusRef={cancelButtonRef}
      role="alertdialog"
      variant="card"
      labelledBy={titleId}
      describedBy={messageId}
    >
      <h3 id={titleId} className="text-lg font-semibold mb-3">
        {title}
      </h3>
      <p id={messageId} className={`mb-6 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>{message}</p>
      <div className="flex justify-end gap-3">
        <button
          type="button"
          ref={cancelButtonRef}
          onClick={onClose}
          className={`px-4 py-2 rounded-lg font-medium transition-colors ${modalCardCancelButtonClass(isDark)}`}
        >
          {t('cancel')}
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium transition-colors"
        >
          {confirmLabel ?? t('delete')}
        </button>
      </div>
    </ModalDialog>
  );
};

export default ConfirmModal;

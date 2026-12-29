import { useRef } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import ModalDialog from './ModalDialog';

function TestDialog({
  isOpen = true,
  onClose,
  onSubmit,
  portal = false,
  role = 'dialog',
}: Readonly<{
  isOpen?: boolean;
  onClose: () => void;
  onSubmit?: () => void;
  portal?: boolean;
  role?: 'dialog' | 'alertdialog';
}>) {
  const focusRef = useRef<HTMLButtonElement>(null);
  return (
    <ModalDialog
      isOpen={isOpen}
      isDark
      onClose={onClose}
      initialFocusRef={focusRef}
      labelledBy="test-dialog-title"
      describedBy="test-dialog-desc"
      role={role}
      portal={portal}
      onSubmit={onSubmit ? (event) => {
        event.preventDefault();
        onSubmit();
      } : undefined}
    >
      <h3 id="test-dialog-title">Sample dialog</h3>
      <p id="test-dialog-desc">Dialog description</p>
      <button ref={focusRef} type={onSubmit ? 'submit' : 'button'}>
        Action
      </button>
    </ModalDialog>
  );
}

describe('ModalDialog', () => {
  it('renders nothing while closed and traps focus, Escape, and backdrop clicks when open', () => {
    const onClose = vi.fn();
    const { rerender } = render(<TestDialog isOpen={false} onClose={onClose} />);
    expect(screen.queryByRole('dialog')).toBeNull();

    rerender(<TestDialog isOpen onClose={onClose} />);
    const dialog = screen.getByRole('dialog', { name: 'Sample dialog' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toHaveAttribute('aria-describedby', 'test-dialog-desc');
    expect(screen.getByRole('button', { name: 'Action' })).toHaveFocus();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);

    const backdrop = dialog.parentElement?.querySelector('button[aria-hidden="true"]');
    expect(backdrop).not.toBeNull();
    fireEvent.click(backdrop!);
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('supports portaled form dialogs and alertdialog role', () => {
    const onClose = vi.fn();
    const onSubmit = vi.fn();
    render(<TestDialog onClose={onClose} onSubmit={onSubmit} portal role="alertdialog" />);

    const dialog = screen.getByRole('alertdialog', { name: 'Sample dialog' });
    expect(dialog.tagName).toBe('FORM');
    expect(dialog.closest('body')).toBe(document.body);

    fireEvent.submit(dialog);
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });
});

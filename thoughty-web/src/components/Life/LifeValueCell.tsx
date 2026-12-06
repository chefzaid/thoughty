import { useState, type ClipboardEvent, type KeyboardEvent, type MouseEvent } from 'react';

/** Where the arrow keys and Enter go from a cell. */
export type GridMove = 'up' | 'down' | 'left' | 'right';

interface LifeValueCellProps {
  /** What the cell holds as saved: empty for no data. */
  readonly saved: string;
  /** Read out with the cell: the metric and the period. */
  readonly label: string;
  /** The value in words (a rating's label, a trend's word), shown on hover. */
  readonly hint?: string | null;
  /** The cell takes words: phones show their full keyboard. */
  readonly words?: boolean;
  /** The id of what explains the words the cell takes, read after its label. */
  readonly describedBy?: string;
  /** The one cell of the grid that Tab reaches. */
  readonly active: boolean;
  readonly disabled: boolean;
  readonly errorId?: string;
  readonly registerInput: (input: HTMLInputElement | null) => void;
  readonly onFocus: () => void;
  /** Moves the focus to the next cell that way; false when there is none. */
  readonly onMove: (move: GridMove) => boolean;
  /** Saves the text typed; resolves to false when it was refused, so it stays to be fixed. */
  readonly onCommit: (text: string) => Promise<boolean>;
  /** Drops a refusal once the text is put back as saved. */
  readonly onRevert: () => void;
  /** A key the grid handles first (drawing a block, filling, undoing): true when it did. `drafting`: the cell has text not saved. */
  readonly onKey?: (event: KeyboardEvent<HTMLInputElement>, drafting: boolean) => boolean;
  /** Text pasted: true when the grid pasted it as a block, so it is not typed into the cell. */
  readonly onPasteText?: (text: string) => boolean;
  readonly onCopy?: (event: ClipboardEvent<HTMLInputElement>) => void;
  readonly onMouseDown?: (event: MouseEvent<HTMLInputElement>) => void;
}

/**
 * One period of the grid, edited as typed: the arrow keys move between cells (left and right once the caret
 * reaches the edge of the text), Enter saves and goes down, Escape puts back what was saved, and leaving the cell saves it.
 */
function LifeValueCell({
  saved, label, hint, words = false, describedBy, active, disabled, errorId, registerInput, onFocus, onMove, onCommit, onRevert, onKey, onPasteText, onCopy, onMouseDown,
}: LifeValueCellProps) {
  const [draft, setDraft] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const text = draft ?? saved;

  const commit = async () => {
    if (draft === null || draft === saved || saving) return;
    setSaving(true);
    const accepted = await onCommit(draft);
    setSaving(false);
    if (accepted) setDraft(null);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (onKey?.(event, draft !== null && draft !== saved)) return;
    const input = event.currentTarget;
    const atStart = input.selectionStart === 0;
    const atEnd = input.selectionEnd === input.value.length;
    const moves: Partial<Record<string, GridMove | null>> = {
      ArrowUp: 'up',
      ArrowDown: 'down',
      ArrowLeft: atStart ? 'left' : null,
      ArrowRight: atEnd ? 'right' : null,
    };
    const move = moves[event.key];
    if (move) {
      event.preventDefault();
      onMove(move);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      if (!onMove('down')) void commit();
    } else if (event.key === 'Escape' && draft !== null) {
      event.preventDefault();
      setDraft(null);
      onRevert();
    }
  };

  return (
    <input
      ref={registerInput}
      type="text"
      inputMode={words ? 'text' : 'decimal'}
      autoComplete="off"
      className={`life-cell privacy-text${words ? ' life-cell--words' : ''}${errorId ? ' is-invalid' : ''}`}
      value={text}
      tabIndex={active ? 0 : -1}
      disabled={disabled}
      aria-label={label}
      aria-invalid={errorId ? true : undefined}
      aria-describedby={[errorId, describedBy].filter(Boolean).join(' ') || undefined}
      aria-busy={saving || undefined}
      title={hint ?? undefined}
      onFocus={(event) => {
        event.currentTarget.select();
        onFocus();
      }}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={() => void commit()}
      onKeyDown={onKeyDown}
      onCopy={onCopy}
      onMouseDown={onMouseDown}
      onPaste={(event) => {
        if (onPasteText?.(event.clipboardData.getData('text/plain'))) {
          event.preventDefault();
          setDraft(null);
        }
      }}
    />
  );
}

export default LifeValueCell;

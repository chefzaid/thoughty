import { useLayoutEffect, useRef, type KeyboardEvent } from 'react';

import type { TranslationFunction } from '../../types';

interface LifeReorderHandleProps {
  readonly name: string;
  readonly index: number;
  readonly count: number;
  readonly onMove: (from: number, to: number) => void;
  readonly t: TranslationFunction;
}

/**
 * The keyboard half of reordering: a handle that moves its item up or down with the arrow keys and keeps the focus
 * once the list is drawn again in its new order.
 */
function LifeReorderHandle({ name, index, count, onMove, t }: LifeReorderHandleProps) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const moving = useRef(false);

  useLayoutEffect(() => {
    if (moving.current && document.activeElement !== buttonRef.current) buttonRef.current?.focus();
    moving.current = false;
  }, [index]);

  const onKeyDown = (event: KeyboardEvent) => {
    const step = { ArrowUp: -1, ArrowDown: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const target = index + step;
    if (target < 0 || target >= count) return;
    moving.current = true;
    onMove(index, target);
  };

  return (
    <button
      ref={buttonRef}
      type="button"
      className="life-drag-handle"
      title={t('dragToReorder')}
      aria-label={t('lifeMoveHandle', { name })}
      aria-describedby="life-reorder-help"
      onKeyDown={onKeyDown}
    >
      <span className="codicon codicon-gripper" aria-hidden="true" />
    </button>
  );
}

/** What the handles say they do, once per page for every handle. */
export function LifeReorderHelp({ t }: { readonly t: TranslationFunction }) {
  return <p id="life-reorder-help" className="sr-only">{t('lifeMoveHelp')}</p>;
}

export default LifeReorderHandle;

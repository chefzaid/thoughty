import { useRef, type DragEvent } from 'react';

/** The drag-and-drop half of reordering: the props each item of a list takes, moving `from` onto `to` when dropped. */
export function useDragOrder(onMove: (from: number, to: number) => void) {
  const dragFrom = useRef<number | null>(null);
  return (index: number) => ({
    draggable: true,
    onDragStart: (event: DragEvent) => {
      dragFrom.current = index;
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', String(index));
    },
    onDragOver: (event: DragEvent) => {
      if (dragFrom.current !== null) event.preventDefault();
    },
    onDrop: (event: DragEvent) => {
      event.preventDefault();
      const from = dragFrom.current;
      dragFrom.current = null;
      if (from !== null && from !== index) onMove(from, index);
    },
    onDragEnd: () => {
      dragFrom.current = null;
    },
  });
}

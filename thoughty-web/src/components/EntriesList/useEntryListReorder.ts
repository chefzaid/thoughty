import { useCallback, useEffect, useState, type KeyboardEvent, type PointerEvent } from 'react';
import type { GroupedEntries } from '../../types';
import { isManuallyOrdered } from '../../utils/entryTime';

interface UseEntryListReorderParams {
    readonly groupedEntries: GroupedEntries;
    readonly onReorderEntries?: (date: string, orderedIds: number[]) => void;
}

/**
 * Pointer and keyboard drag-to-reorder state for untimed entries sharing a day in `EntriesList`.
 */
export function useEntryListReorder({ groupedEntries, onReorderEntries }: UseEntryListReorderParams) {
    const [dragEntryId, setDragEntryId] = useState<number | null>(null);
    const [dragDate, setDragDate] = useState<string | null>(null);
    const [dragOverId, setDragOverId] = useState<number | null>(null);

    const handleDragStart = useCallback((event: PointerEvent, entryId: number, date: string) => {
        if (event.pointerType === 'mouse' && event.button !== 0) {
            return;
        }

        event.preventDefault();
        setDragEntryId(entryId);
        setDragDate(date);
        setDragOverId(entryId);
    }, []);

    const handleDragOver = useCallback((entryId: number) => {
        setDragOverId(entryId);
    }, []);

    const handleDragEnd = useCallback(() => {
        setDragEntryId(null);
        setDragDate(null);
        setDragOverId(null);
    }, []);

    const applyReorder = useCallback((date: string, targetEntryId: number) => {
        const fromId = dragEntryId;
        const toId = targetEntryId;
        if (fromId == null || toId == null || fromId === toId || !onReorderEntries) {
            handleDragEnd();
            return;
        }

        // Entries with a time follow it, so only the others are reordered among themselves
        const dayEntries = (groupedEntries[date] ?? []).filter(isManuallyOrdered);
        const ids = dayEntries.map((entry) => entry.id);
        const fromIdx = ids.indexOf(fromId);
        const toIdx = ids.indexOf(toId);
        if (fromIdx === -1 || toIdx === -1) {
            handleDragEnd();
            return;
        }

        ids.splice(fromIdx, 1);
        ids.splice(toIdx, 0, fromId);
        onReorderEntries(date, ids);
        handleDragEnd();
    }, [dragEntryId, groupedEntries, onReorderEntries, handleDragEnd]);

    const handleDropKeyDown = useCallback((event: KeyboardEvent, date: string, targetEntryId: number) => {
        if ((event.key === 'Enter' || event.key === ' ') && dragEntryId != null) {
            event.preventDefault();
            applyReorder(date, targetEntryId);
        }
    }, [applyReorder, dragEntryId]);

    useEffect(() => {
        if (dragEntryId == null) {
            return undefined;
        }

        const handlePointerUp = (): void => {
            handleDragEnd();
        };

        globalThis.addEventListener('pointerup', handlePointerUp);
        return () => globalThis.removeEventListener('pointerup', handlePointerUp);
    }, [dragEntryId, handleDragEnd]);

    return {
        dragEntryId,
        dragDate,
        dragOverId,
        handleDragStart,
        handleDragOver,
        applyReorder,
        handleDropKeyDown,
    };
}

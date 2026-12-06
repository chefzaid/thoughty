import { useRef, useState, type ClipboardEvent, type KeyboardEvent } from 'react';

import type { TranslationFunction } from '../../types';
import { pluralPhrase } from '../../utils/pluralPhrase';
import type { Language } from '../../utils/translations';
import type { LifeValueWrite, LifeValuesOutcome } from './useLife';
import { fillPlan, isBlock, pastedBlock, pastePlan, rangeBetween, rangeHeight, rangeHolds, rangeText, rangeWidth, type GridEditPlan, type GridPoint, type GridRead } from './lifeGridRange';
import type { GridCell, GridRow } from './LifeValueGrid';
import type { GridMove } from './LifeValueCell';
import { lifeCellKey } from './lifeValues';

/** What a grid needs to paste, fill and take either back: how a cell reads text, and how cells are recorded at once. */
export interface GridEditing {
  readonly read: (cell: GridCell, text: string) => GridRead;
  readonly save: (writes: readonly LifeValueWrite[]) => Promise<LifeValuesOutcome>;
  readonly language: Language;
  readonly t: TranslationFunction;
}

/** A refusal shown under the grid: the cell, as read out, and why. */
export interface GridRefusal {
  readonly key: string;
  readonly text: string;
}

/** What the last paste, fill or undo did, said once under the grid, with the refusals listed. */
export interface GridSummary {
  readonly text: string;
  readonly refused: readonly GridRefusal[];
}

/** The keys that edit a block, with Ctrl (Cmd on a Mac): copy is the browser's own `copy` event. */
const MOVES: Partial<Record<string, GridMove>> = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };

interface Options {
  readonly rows: readonly GridRow[];
  /** The cell that has (or last had) the focus. */
  readonly active: GridPoint;
  /** Moves the focus to the next cell typed in that way; false when there is none. */
  readonly move: (row: number, col: number, direction: GridMove) => boolean;
  readonly editing?: GridEditing;
}

/**
 * Selecting a block of cells and editing it as a spreadsheet does (ADR 0029 › Bringing history in): Shift with the
 * arrow keys (or Shift+click) draws a block from the cell it starts on, Ctrl+C copies it as tab-separated rows, Ctrl+V
 * pastes a block copied from a spreadsheet (or one value into the whole block), Ctrl+D and Ctrl+R fill down and right,
 * and Ctrl+Z takes the last paste or fill back. Each cell reads its text for its own metric; cells shown but not typed
 * in are left as they are and counted, and what a metric refuses is listed with why, once, under the grid.
 */
export function useLifeGridEditing({ rows, active, move, editing }: Options) {
  const [anchor, setAnchor] = useState<GridPoint | null>(null);
  const [busy, setBusy] = useState(false);
  const [summary, setSummary] = useState<GridSummary | null>(null);
  const [undoable, setUndoable] = useState<{ kind: 'paste' | 'fill'; writes: LifeValueWrite[] } | null>(null);
  const [announcement, setAnnouncement] = useState('');
  // Set while Shift draws a block, so the cell taking the focus keeps the block's first corner
  const extending = useRef(false);
  const range = rangeBetween(anchor ?? active, active);
  const many = rangeHeight(range) * rangeWidth(range) > 1;

  const announce = (focus: GridPoint) => {
    if (!editing) return;
    const block = rangeBetween(anchor ?? active, focus);
    const first = rows[block.top]?.cells[block.left];
    const last = rows[block.bottom]?.cells[block.right];
    const count = rangeHeight(block) * rangeWidth(block);
    setAnnouncement(count > 1 && first && last
      ? pluralPhrase(editing.t, 'lifeGridSelected', count, editing.language, { first: first.label, last: last.label })
      : '');
  };

  /** The cell taking the focus: the end of a block being drawn, or a single cell once the focus moves on its own. */
  const focused = (row: number, col: number) => {
    if (extending.current) {
      extending.current = false;
      announce([row, col]);
      return;
    }
    setAnchor(null);
    setAnnouncement('');
  };

  const run = async (kind: 'paste' | 'fill', plan: GridEditPlan) => {
    if (!editing) return;
    const { t, language } = editing;
    const writes = plan.writes.map(({ cell, value }) => ({ metricId: cell.metric.id, period: cell.period, value }));
    const labels = new Map(plan.writes.map(({ cell }) => [lifeCellKey(cell.metric.id, cell.period), cell.label]));
    setBusy(true);
    const outcome = writes.length > 0 ? await editing.save(writes) : { saved: [], refused: [], error: null };
    setBusy(false);
    const done = outcome.saved.filter((change) => change.after !== null).length;
    const cleared = outcome.saved.length - done;
    const refused: GridRefusal[] = [
      ...plan.refused.map(({ cell, problem }) => ({ key: lifeCellKey(cell.metric.id, cell.period), text: t('lifeGridRefusal', { cell: cell.label, problem }) })),
      ...outcome.refused.map((refusal) => {
        const key = lifeCellKey(refusal.metricId, refusal.period);
        return { key, text: t('lifeGridRefusal', { cell: labels.get(key) ?? refusal.period, problem: t(`apiError_${refusal.code}`) }) };
      }),
    ];
    // The refusals come last, their count introducing their list
    const parts = [
      pluralPhrase(t, kind === 'paste' ? 'lifeGridPasted' : 'lifeGridFilled', done, language),
      cleared > 0 ? pluralPhrase(t, 'lifeGridCleared', cleared, language) : null,
      plan.skipped.length > 0 ? pluralPhrase(t, 'lifeGridSkipped', plan.skipped.length, language) : null,
      plan.beyond > 0 ? pluralPhrase(t, 'lifeGridBeyond', plan.beyond, language) : null,
      outcome.error && t(outcome.error),
      refused.length > 0 ? pluralPhrase(t, 'lifeGridRefused', refused.length, language) : null,
    ];
    setSummary({ text: parts.filter(Boolean).join(' '), refused });
    const back = outcome.saved.map((change) => ({ metricId: change.metricId, period: change.period, value: change.before }));
    setUndoable(back.length > 0 ? { kind, writes: back } : null);
  };

  const paste = (text: string): boolean => {
    if (!editing || busy || (!many && !isBlock(text))) return false;
    void run('paste', pastePlan(rows, range, pastedBlock(text), editing.read));
    return true;
  };

  const fill = (direction: 'down' | 'right') => {
    if (!editing || busy) return;
    const plan = fillPlan(rows, range, direction, editing.read);
    if (plan) void run('fill', plan);
    else setSummary({ text: editing.t('lifeGridNothingToFill'), refused: [] });
  };

  const undo = () => {
    if (!undoable || busy) return;
    const writes = undoable.writes;
    setUndoable(null);
    if (!editing) return;
    setBusy(true);
    void editing.save(writes).then((outcome) => {
      setBusy(false);
      const { t, language } = editing;
      setSummary({ text: [pluralPhrase(t, 'lifeGridUndone', outcome.saved.length, language), outcome.error && t(outcome.error)].filter(Boolean).join(' '), refused: [] });
    });
  };

  /** A key pressed in a cell: true when it edited the block, so the cell does nothing more with it. */
  const onKey = (row: number, col: number, event: KeyboardEvent<HTMLInputElement>, drafting: boolean): boolean => {
    if (!editing) return false;
    const direction = MOVES[event.key];
    const input = event.currentTarget;
    // Left and right draw a block once the caret is at the edge of the text, as they move between cells
    const atEdge = direction === 'left' ? input.selectionStart === 0 : direction !== 'right' || input.selectionEnd === input.value.length;
    if (event.shiftKey && direction && atEdge && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault();
      extending.current = true;
      setAnchor((current) => current ?? [row, col]);
      if (!move(row, col, direction)) extending.current = false;
      return true;
    }
    if (event.key === 'Escape' && anchor && !drafting) {
      setAnchor(null);
      setAnnouncement('');
      return true;
    }
    if (!(event.ctrlKey || event.metaKey) || event.altKey) return false;
    const key = event.key.toLowerCase();
    if (key === 'd' || key === 'r') {
      event.preventDefault();
      fill(key === 'd' ? 'down' : 'right');
      return true;
    }
    if (key === 'z' && !event.shiftKey && !drafting && undoable) {
      event.preventDefault();
      undo();
      return true;
    }
    return false;
  };

  /** Copies the block as spreadsheets do; a single cell copies its own text, selected or not, as the browser does. */
  const onCopy = (event: ClipboardEvent<HTMLInputElement>) => {
    if (!many) return;
    event.preventDefault();
    event.clipboardData.setData('text/plain', rangeText(rows, range));
    if (editing) setAnnouncement(pluralPhrase(editing.t, 'lifeGridCopied', rangeHeight(range) * rangeWidth(range), editing.language));
  };

  /** Shift+click draws a block from the cell that has the focus to the one clicked. */
  const onMouseDown = (shiftKey: boolean) => {
    if (!editing || !shiftKey) return;
    extending.current = true;
    setAnchor((current) => current ?? active);
  };

  return {
    editable: Boolean(editing),
    selected: (row: number, col: number) => many && rangeHolds(range, row, col),
    many,
    busy,
    summary,
    announcement,
    undoKind: undoable?.kind ?? null,
    focused,
    onKey,
    onCopy,
    onMouseDown,
    paste,
    fill,
    undo,
  };
}

export type LifeGridEditingState = ReturnType<typeof useLifeGridEditing>;

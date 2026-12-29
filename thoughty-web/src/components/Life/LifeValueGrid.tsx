import { useId, useRef, useState, type ReactNode } from 'react';

import type { LifeMetric } from '../../services/api';
import { heatClass, type LifeHeat } from './lifeHeat';
import LifeGridTools from './LifeGridTools';
import LifeValueCell, { type GridMove } from './LifeValueCell';
import { useLifeGridEditing, type GridEditing } from './useLifeGridEditing';
import './LifeImport.css';

/** A cell of the grid: one metric's value for one period. */
export interface GridCell {
  readonly metric: LifeMetric;
  readonly period: string;
  /** The metric and the period, as read out (Happiness, March 2026). */
  readonly label: string;
  /** What the cell holds as saved: empty for no data. */
  readonly saved: string;
  readonly hint?: string | null;
  /** The id of what explains the words the cell takes (the metric's legend). */
  readonly describedBy?: string;
  /** The cell takes words, not a number. */
  readonly words?: boolean;
  /**
   * Shown, not typed in: a period outside the metric's dates with no value (not missing), or a value of the metric it
   * succeeds, read with that metric's definition.
   */
  readonly readOnly?: boolean;
  /** A value kept outside the metric's dates: it can still be changed, and is shown apart. */
  readonly outside?: boolean;
  /** Why the cell is shown apart, on hover. */
  readonly note?: string;
  /** What a cell shown, not typed in, reads out in full: its metric and period, its value and why. */
  readonly readOut?: string;
  /** Where its value falls on the metric's scale, as a colour and a bar (none without a value or a scale). */
  readonly heat?: LifeHeat | null;
  /** Worked out, not typed in: a counter's count of the period's entries, or a formula's value (or its lack); shown with its heat. */
  readonly counted?: boolean;
  /** How many notes (entries) are written about the value; marked in the cell when there are some. */
  readonly noteCount?: number;
  /** Covers only part of its period (e.g. `@50%` for a metric that started mid-month). */
  readonly partial?: boolean;
}

export interface GridRow {
  readonly key: string;
  readonly header: string;
  /** The row's full name, read out in place of a short header (Monday 2 March for Mon 2). */
  readonly fullHeader?: string;
  /** Null where the row has no such period (week 53 of a year of 52 weeks). */
  readonly cells: readonly (GridCell | null)[];
}

export interface GridColumn {
  readonly key: string;
  readonly label: string;
  /** The column's full name, read out in place of a short label (March for Mar). */
  readonly fullLabel?: string;
}

interface LifeValueGridProps {
  readonly caption: string;
  /** The name of the column of row headers (Year, Metric). */
  readonly cornerLabel: string;
  readonly columns: readonly GridColumn[];
  readonly rows: readonly GridRow[];
  /** Saves a cell's text; resolves to why it was refused, or null once saved. */
  readonly onSave: (cell: GridCell, text: string) => Promise<string | null>;
  readonly disabled?: boolean;
  /**
   * What is offered under the grid for the cell last used (its notes, and writing one), once a cell has had the focus:
   * the next stop of Tab after the grid.
   */
  readonly cellTools?: (cell: GridCell) => ReactNode;
  /** Read after the label of a cell with notes (Has notes). */
  readonly notedLabel?: string;
  /** Pasting a block, filling down or right, and taking either back (none: one cell at a time). */
  readonly editing?: GridEditing;
}

/** The cell that takes Tab: the one asked for if it is typed in, or else the first that is. */
function tabCell(rows: readonly GridRow[], row: number, col: number): [number, number] {
  const typed = (cell: GridCell | null | undefined) => Boolean(cell && !cell.readOnly);
  if (typed(rows[row]?.cells[col])) return [row, col];
  for (const [rowIndex, each] of rows.entries()) {
    const colIndex = each.cells.findIndex(typed);
    if (colIndex >= 0) return [rowIndex, colIndex];
  }
  return [row, col];
}

const MOVES: Record<GridMove, [number, number]> = { up: [-1, 0], down: [1, 0], left: [0, -1], right: [0, 1] };

/**
 * A table of periods to fill in, which screen readers follow by its row and column headers. One cell takes Tab
 * (the one last used), and the arrow keys move between cells; each cell saves when left. A refused value stays in its
 * cell, marked, with why under the table. Periods outside a metric's dates, and the values of the metric it succeeds,
 * are shown greyed and are not typed in. A value on a scale takes its heatmap colour and bar. With `editing`, Shift
 * draws a block of cells to copy, paste into, fill and take back (`useLifeGridEditing`), its tools under the grid.
 */
function LifeValueGrid({ caption, cornerLabel, columns, rows, onSave, disabled = false, cellTools, notedLabel, editing }: LifeValueGridProps) {
  const [active, setActive] = useState<[number, number]>([0, 0]);
  const [used, setUsed] = useState(false);
  const [problem, setProblem] = useState<{ row: number; col: number; text: string } | null>(null);
  const inputs = useRef(new Map<string, HTMLInputElement>());
  const id = useId();
  const errorId = `${id}-error`;
  const notedId = `${id}-noted`;
  // Rows or columns gone since (a metric archived, say): the last cell left takes Tab; a cell shown, not typed in (an
  // earlier definition's value, a period not tracked), passes Tab on to the first cell that is typed in
  const [activeRow, activeCol] = tabCell(rows, Math.min(active[0], rows.length - 1), Math.min(active[1], columns.length - 1));

  /** Moves to the next cell typed in that way, over the cells shown but not typed in (a counter's counts, say). */
  const move = (row: number, col: number, direction: GridMove): boolean => {
    const [rowStep, colStep] = MOVES[direction];
    const span = Math.max(rows.length, columns.length);
    for (let step = 1; step <= span; step += 1) {
      const target = inputs.current.get(`${row + rowStep * step}:${col + colStep * step}`);
      if (target) {
        target.focus();
        return true;
      }
    }
    return false;
  };
  const usedCell = used ? rows[activeRow]?.cells[activeCol] : null;
  const edits = useLifeGridEditing({ rows, active: [activeRow, activeCol], move, editing });

  const commit = async (row: number, col: number, cell: GridCell, text: string): Promise<boolean> => {
    const refused = await onSave(cell, text);
    setProblem((current) => {
      if (refused) return { row, col, text: `${cell.label}: ${refused}` };
      return current?.row === row && current.col === col ? null : current;
    });
    return refused === null;
  };

  return (
    <>
      <div className="life-grid-scroll">
        <table className="life-grid">
          <caption>{caption}</caption>
          <thead>
            <tr>
              <th scope="col">{cornerLabel}</th>
              {columns.map((column) => (
                <th key={column.key} scope="col" abbr={column.fullLabel} title={column.fullLabel}>{column.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, rowIndex) => (
              <tr key={row.key}>
                <th scope="row" abbr={row.fullHeader} title={row.fullHeader}>{row.header}</th>
                {row.cells.map((cell, colIndex) => {
                  if (!cell) return <td key={`none-${columns[colIndex]?.key}`} className="life-grid-none" />;
                  const noted = (cell.noteCount ?? 0) > 0 ? 'life-grid-noted' : null;
                  const selected = edits.selected(rowIndex, colIndex) ? 'life-grid-selected' : null;
                  if (cell.readOnly) {
                    const kind = cell.counted ? ['life-grid-counted', cell.heat && heatClass(cell.heat)] : [cell.saved ? 'life-grid-earlier' : 'life-grid-outside'];
                    return (
                      <td key={cell.period + cell.metric.id} className={[...kind, noted, selected].filter(Boolean).join(' ')} title={cell.hint ?? cell.note}>
                        <span className="sr-only">{cell.readOut}</span>
                        <span className="privacy-text" aria-hidden="true">{cell.saved}</span>
                      </td>
                    );
                  }
                  const invalid = problem?.row === rowIndex && problem.col === colIndex;
                  const className = [cell.outside && 'life-grid-outside', cell.partial && 'life-grid-partial', cell.heat && heatClass(cell.heat), noted, selected].filter(Boolean).join(' ');
                  return (
                    <td key={cell.period + cell.metric.id} className={className || undefined}>
                      <LifeValueCell
                        saved={cell.saved}
                        label={cell.label}
                        hint={cell.outside ? [cell.hint, cell.note].filter(Boolean).join(' · ') : cell.hint}
                        words={cell.words}
                        describedBy={[noted && notedLabel && notedId, cell.describedBy].filter(Boolean).join(' ') || undefined}
                        active={activeRow === rowIndex && activeCol === colIndex}
                        disabled={disabled}
                        errorId={invalid ? errorId : undefined}
                        registerInput={(input) => {
                          const key = `${rowIndex}:${colIndex}`;
                          if (input) inputs.current.set(key, input);
                          else inputs.current.delete(key);
                        }}
                        onFocus={() => {
                          setActive([rowIndex, colIndex]);
                          setUsed(true);
                          edits.focused(rowIndex, colIndex);
                        }}
                        onMove={(direction) => move(rowIndex, colIndex, direction)}
                        onKey={edits.editable ? (event, drafting) => edits.onKey(rowIndex, colIndex, event, drafting) : undefined}
                        onPasteText={edits.editable ? edits.paste : undefined}
                        onCopy={edits.onCopy}
                        onMouseDown={(event) => edits.onMouseDown(event.shiftKey)}
                        onCommit={(text) => commit(rowIndex, colIndex, cell, text)}
                        onRevert={() => invalid && setProblem(null)}
                      />
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p id={errorId} className="life-error life-grid-error" role="alert">{problem?.text}</p>
      {notedLabel && <span id={notedId} className="sr-only">{notedLabel}</span>}
      {cellTools && usedCell && cellTools(usedCell)}
      {editing && used && <LifeGridTools editing={edits} grid={caption} t={editing.t} />}
    </>
  );
}

export default LifeValueGrid;

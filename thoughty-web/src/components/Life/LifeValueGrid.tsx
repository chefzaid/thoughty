import { useId, useRef, useState } from 'react';

import type { LifeMetric } from '../../services/api';
import { heatClass, type LifeHeat } from './lifeHeat';
import LifeValueCell, { type GridMove } from './LifeValueCell';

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
 * are shown greyed and are not typed in. A value on a scale takes its heatmap colour and bar.
 */
function LifeValueGrid({ caption, cornerLabel, columns, rows, onSave, disabled = false }: LifeValueGridProps) {
  const [active, setActive] = useState<[number, number]>([0, 0]);
  const [problem, setProblem] = useState<{ row: number; col: number; text: string } | null>(null);
  const inputs = useRef(new Map<string, HTMLInputElement>());
  const id = useId();
  const errorId = `${id}-error`;
  // Rows or columns gone since (a metric archived, say): the last cell left takes Tab; a cell shown, not typed in (an
  // earlier definition's value, a period not tracked), passes Tab on to the first cell that is typed in
  const [activeRow, activeCol] = tabCell(rows, Math.min(active[0], rows.length - 1), Math.min(active[1], columns.length - 1));

  const move = (row: number, col: number, direction: GridMove): boolean => {
    const [rowStep, colStep] = MOVES[direction];
    const target = inputs.current.get(`${row + rowStep}:${col + colStep}`);
    target?.focus();
    return target !== undefined;
  };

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
                  if (cell.readOnly) {
                    return (
                      <td key={cell.period + cell.metric.id} className={cell.saved ? 'life-grid-earlier' : 'life-grid-outside'} title={cell.hint ?? cell.note}>
                        <span className="sr-only">{cell.readOut}</span>
                        <span className="privacy-text" aria-hidden="true">{cell.saved}</span>
                      </td>
                    );
                  }
                  const invalid = problem?.row === rowIndex && problem.col === colIndex;
                  const className = [cell.outside && 'life-grid-outside', cell.heat && heatClass(cell.heat)].filter(Boolean).join(' ');
                  return (
                    <td key={cell.period + cell.metric.id} className={className || undefined}>
                      <LifeValueCell
                        saved={cell.saved}
                        label={cell.label}
                        hint={cell.outside ? [cell.hint, cell.note].filter(Boolean).join(' · ') : cell.hint}
                        words={cell.words}
                        describedBy={cell.describedBy}
                        active={activeRow === rowIndex && activeCol === colIndex}
                        disabled={disabled}
                        errorId={invalid ? errorId : undefined}
                        registerInput={(input) => {
                          const key = `${rowIndex}:${colIndex}`;
                          if (input) inputs.current.set(key, input);
                          else inputs.current.delete(key);
                        }}
                        onFocus={() => setActive([rowIndex, colIndex])}
                        onMove={(direction) => move(rowIndex, colIndex, direction)}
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
    </>
  );
}

export default LifeValueGrid;

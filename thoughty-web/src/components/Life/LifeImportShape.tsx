import { useId } from 'react';

import type { TranslationFunction } from '../../types';
import { cellName } from '../../utils/xlsxReader';
import { sheetColumns, type ImportColumns, type ImportLayout } from './lifeImportRead';
import type { LifeImportState } from './useLifeImport';

const LAYOUTS: readonly ImportLayout[] = ['grid', 'rows', 'long'];
/** The rows and columns of the sheet shown, to see what was read. */
const PREVIEW_ROWS = 6;
const PREVIEW_COLUMNS = 8;

interface LifeImportShapeProps {
  readonly state: LifeImportState;
  readonly t: TranslationFunction;
}

/**
 * How the sheet is read: which sheet of a workbook, its layout (guessed, then the writer's), the columns of its dates,
 * names and values, and its first rows as read, by their spreadsheet names (A1).
 */
function LifeImportShape({ state, t }: LifeImportShapeProps) {
  const id = useId();
  const { sheet, shape } = state;
  if (!sheet) return null;
  const columns = sheetColumns(sheet.rows);
  const setColumn = (which: keyof ImportColumns, col: number) => state.setShape({ ...shape, columns: { ...shape.columns, [which]: col } });
  const columnSelect = (which: keyof ImportColumns, label: string) => (
    <label className="life-field" htmlFor={`${id}-${which}`}>
      <span>{label}</span>
      <select id={`${id}-${which}`} className="life-input" value={shape.columns[which]} onChange={(event) => setColumn(which, Number(event.target.value))}>
        {columns.map((column) => <option key={column.col} value={column.col}>{column.label}</option>)}
      </select>
    </label>
  );
  const width = Math.min(PREVIEW_COLUMNS, columns.length);

  return (
    <section className="life-section" aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`} className="life-section-title">{t('lifeImportLayoutTitle')}</h2>
      {state.file && state.file.spreadsheet.sheets.length > 1 && (
        <label className="life-field" htmlFor={`${id}-sheet`}>
          <span>{t('lifeImportSheet')}</span>
          <select id={`${id}-sheet`} className="life-input" value={state.sheetIndex} onChange={(event) => state.chooseSheet(Number(event.target.value))}>
            {state.file.spreadsheet.sheets.map((each, index) => <option key={each.name + String(index)} value={index}>{each.name}</option>)}
          </select>
        </label>
      )}
      <fieldset className="life-import-layouts">
        <legend>{t('lifeImportLayout')}</legend>
        {LAYOUTS.map((layout) => (
          <div key={layout} className="life-import-layout">
            <label className="life-check">
              <input type="radio" name={`${id}-layout`} checked={shape.layout === layout} onChange={() => state.setShape({ ...shape, layout })} aria-describedby={`${id}-${layout}-help`} />
              <span>{t(`lifeImportLayout_${layout}`)}</span>
            </label>
            <span id={`${id}-${layout}-help`} className="life-muted">{t(`lifeImportLayout_${layout}Help`)}</span>
          </div>
        ))}
      </fieldset>
      {shape.layout !== 'grid' && (
        <div className="life-form-grid">
          {columnSelect('date', t('lifeImportDateColumn'))}
          {shape.layout === 'long' && columnSelect('name', t('lifeImportNameColumn'))}
          {shape.layout === 'long' && columnSelect('value', t('lifeImportValueColumn'))}
        </div>
      )}
      <div className="life-grid-scroll">
        <table className="life-import-preview">
          <caption>{t('lifeImportPreview', { sheet: sheet.name })}</caption>
          <thead>
            <tr>
              <td />
              {columns.slice(0, width).map((column) => <th key={column.col} scope="col">{cellName(0, column.col).replace(/\d+$/, '')}</th>)}
            </tr>
          </thead>
          <tbody>
            {sheet.rows.slice(0, PREVIEW_ROWS).map((row, rowIndex) => (
              <tr key={cellName(rowIndex, 0)}>
                <th scope="row">{rowIndex + 1}</th>
                {row.slice(0, width).map((text, col) => <td key={cellName(rowIndex, col)} className="privacy-text">{text}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default LifeImportShape;

import type { TranslationFunction } from '../../types';
import type { LifeGridEditingState } from './useLifeGridEditing';

/** The refusals listed at most; the rest are counted. */
const REFUSALS_SHOWN = 10;

interface LifeGridToolsProps {
  readonly editing: LifeGridEditingState;
  /** The grid's caption, naming its tools apart from the other grids'. */
  readonly grid: string;
  readonly t: TranslationFunction;
}

/**
 * Under a grid once a cell was used: **Fill down** and **Fill right** (Ctrl+D and Ctrl+R in a cell), **Undo** of the last
 * paste or fill (Ctrl+Z), what the last one did, said once to screen readers, and what its metrics refused, with why.
 * The block being drawn with Shift is read out as it grows.
 */
function LifeGridTools({ editing, grid, t }: LifeGridToolsProps) {
  const { summary, undoKind, busy } = editing;
  const more = (summary?.refused.length ?? 0) - REFUSALS_SHOWN;
  return (
    <div className="life-grid-tools">
      <div className="life-grid-actions" role="group" aria-label={t('lifeGridActions', { grid })}>
        <button type="button" className="life-button life-button--small" aria-keyshortcuts="Control+D Meta+D" disabled={busy} onClick={() => editing.fill('down')}>
          {t('lifeGridFillDown')}
        </button>
        <button type="button" className="life-button life-button--small" aria-keyshortcuts="Control+R Meta+R" disabled={busy} onClick={() => editing.fill('right')}>
          {t('lifeGridFillRight')}
        </button>
        {undoKind && (
          <button type="button" className="life-button life-button--small" aria-keyshortcuts="Control+Z Meta+Z" disabled={busy} onClick={editing.undo}>
            {t(undoKind === 'paste' ? 'lifeGridUndoPaste' : 'lifeGridUndoFill')}
          </button>
        )}
      </div>
      <p className="sr-only" aria-live="polite">{editing.announcement}</p>
      <p className="life-grid-summary" role="status">{busy ? t('lifeGridSaving') : summary?.text}</p>
      {summary && summary.refused.length > 0 && (
        <ul className="life-grid-refusals">
          {summary.refused.slice(0, REFUSALS_SHOWN).map((refusal) => <li key={refusal.key}>{refusal.text}</li>)}
          {more > 0 && <li>{t('lifeGridMoreRefused', { count: more })}</li>}
        </ul>
      )}
    </div>
  );
}

export default LifeGridTools;

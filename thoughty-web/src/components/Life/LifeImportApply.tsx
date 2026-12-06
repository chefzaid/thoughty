import { useId } from 'react';

import type { TranslationFunction } from '../../types';
import { pluralPhrase } from '../../utils/pluralPhrase';
import type { Language } from '../../utils/translations';
import { LIFE_IMPORT_MAX_VALUES, type ImportRefusal } from './lifeImportPlan';
import type { LifeImportState } from './useLifeImport';

/** The refusals listed at most; the rest are counted. */
const REFUSALS_SHOWN = 20;

interface LifeImportApplyProps {
  readonly state: LifeImportState;
  readonly language: Language;
  readonly t: TranslationFunction;
}

function Refusals({ refused, t }: { readonly refused: readonly ImportRefusal[]; readonly t: TranslationFunction }) {
  if (refused.length === 0) return null;
  return (
    <ul className="life-grid-refusals">
      {refused.slice(0, REFUSALS_SHOWN).map((refusal) => <li key={refusal.ref}>{refusal.text}</li>)}
      {refused.length > REFUSALS_SHOWN && <li>{t('lifeGridMoreRefused', { count: refused.length - REFUSALS_SHOWN })}</li>}
    </ul>
  );
}

/**
 * Before importing: whether values already recorded are replaced, what the import would do (new values, replaced or
 * kept ones, those already there, periods worked out from entries or a log, values left out), what is refused and why,
 * and **Import**; then what it did, what the API refused, and **Undo the import**.
 */
function LifeImportApply({ state, language, t }: LifeImportApplyProps) {
  const id = useId();
  const { plan, result, busy } = state;
  const count = (key: string, value: number) => (value > 0 ? pluralPhrase(t, key, value, language) : null);
  const parts = [
    count('lifeImportAdded', plan.added),
    count('lifeImportReplaced', plan.replaced),
    count('lifeImportKept', plan.kept),
    count('lifeImportSame', plan.same),
    count('lifeImportWorked', plan.worked),
    count('lifeImportUnmatched', plan.unmatched),
    count('lifeImportRefusedCount', plan.refused.length),
  ].filter(Boolean);
  const tooMany = plan.writes.length > LIFE_IMPORT_MAX_VALUES;

  return (
    <section className="life-section" aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`} className="life-section-title">{t('lifeImportCheckTitle')}</h2>
      <label className="life-check">
        <input type="checkbox" checked={state.replace} onChange={(event) => state.setReplace(event.target.checked)} aria-describedby={`${id}-replace`} />
        <span>{t('lifeImportReplace')}</span>
      </label>
      <p id={`${id}-replace`} className="life-muted">{t('lifeImportReplaceHelp')}</p>
      <p className="life-import-summary">{parts.length > 0 ? parts.join(' · ') : t('lifeImportNothing')}</p>
      <Refusals refused={plan.refused} t={t} />
      {tooMany && <p className="life-error">{t('lifeImportTooMany', { count: LIFE_IMPORT_MAX_VALUES.toLocaleString(language) })}</p>}
      <div className="life-form-actions">
        <button
          type="button"
          className="life-button life-button--primary"
          disabled={busy || plan.writes.length === 0 || tooMany}
          onClick={() => void state.apply()}
        >
          {pluralPhrase(t, 'lifeImportApply', plan.writes.length, language)}
        </button>
        {result?.undo && (
          <button type="button" className="life-button" disabled={busy} onClick={() => void state.undo()}>{t('lifeImportUndo')}</button>
        )}
      </div>
      <p className="life-import-result" role="status">{busy ? t('lifeImportImporting') : result?.text}</p>
      {result && <Refusals refused={result.refused} t={t} />}
    </section>
  );
}

export default LifeImportApply;

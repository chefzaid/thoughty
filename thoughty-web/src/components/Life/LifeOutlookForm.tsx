import { useId, useState, type FormEvent } from 'react';

import type { LifeOutlook, LifeOutlookDraft } from '../../services/api';
import type { TranslationFunction } from '../../types';
import {
  changedOutlooks, OUTLOOK_HOPES, OUTLOOK_INTENTION_MAX_LENGTH, outlookOf, outlookRowName, rowKey, savedFields, type OutlookFields, type OutlookRow,
} from './lifeOutlook';
import type { LifeOutcome } from './useLife';

interface LifeOutlookFormProps {
  readonly year: number;
  readonly rows: readonly OutlookRow[];
  readonly outlooks: readonly LifeOutlook[];
  readonly onSave: (drafts: readonly LifeOutlookDraft[]) => LifeOutcome;
  readonly t: TranslationFunction;
}

/**
 * A year's hopes and intentions, one group per row: the score hoped for, out of 10, and what the writer means to do.
 * Saving writes only the rows changed; a row left with neither takes its outlook away.
 */
function LifeOutlookForm({ year, rows, outlooks, onSave, t }: LifeOutlookFormProps) {
  const id = useId();
  const [edited, setEdited] = useState<Record<string, OutlookFields>>({});
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const fieldsOf = (row: OutlookRow): OutlookFields => edited[rowKey(row.areaId)] ?? savedFields(outlookOf(outlooks, year, row.areaId));
  const change = (row: OutlookRow, next: Partial<OutlookFields>) => {
    setStatus('');
    setEdited((current) => ({ ...current, [rowKey(row.areaId)]: { ...fieldsOf(row), ...next } }));
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const drafts = changedOutlooks(rows, edited, outlooks, year);
    setError('');
    if (drafts.length === 0) {
      setStatus(t('lifeOutlookUnchanged'));
      return;
    }
    setSaving(true);
    const outcome = await onSave(drafts);
    setSaving(false);
    if (outcome) {
      setError(t(outcome));
      return;
    }
    setEdited({});
    setStatus(t('lifeOutlookSaved', { year }));
  };

  return (
    <form className="life-form life-outlook-form" onSubmit={(event) => void submit(event)} noValidate aria-labelledby={`${id}-title`}>
      <h3 id={`${id}-title`} className="life-form-title">{t('lifeOutlookFormTitle', { year })}</h3>
      <p className="life-muted">{t('lifeOutlookFormHint')}</p>
      {rows.map((row) => {
        const key = rowKey(row.areaId);
        const fields = fieldsOf(row);
        return (
          <fieldset key={key} className="life-outlook-row" disabled={saving}>
            <legend className="life-outlook-name">{outlookRowName(row, t)}</legend>
            <div className="life-form-grid">
              <label className="life-field" htmlFor={`${id}-${key}-hope`}>
                <span>{t('lifeOutlookHope')}</span>
                <select id={`${id}-${key}-hope`} className="life-input" value={fields.hope} onChange={(change_) => change(row, { hope: change_.target.value })}>
                  <option value="">{t('lifeOutlookNoHope')}</option>
                  {OUTLOOK_HOPES.map((hope) => <option key={hope} value={hope}>{t('lifeScoreOutOf', { score: hope })}</option>)}
                </select>
              </label>
              <label className="life-field life-field--wide" htmlFor={`${id}-${key}-intention`}>
                <span>{t('lifeOutlookIntention')}</span>
                <textarea
                  id={`${id}-${key}-intention`}
                  className="life-input privacy-text"
                  rows={2}
                  maxLength={OUTLOOK_INTENTION_MAX_LENGTH}
                  value={fields.intention}
                  onChange={(change_) => change(row, { intention: change_.target.value })}
                />
              </label>
            </div>
          </fieldset>
        );
      })}
      {error && <p className="life-error" role="alert">{error}</p>}
      <p className="sr-only" role="status" aria-live="polite">{status}</p>
      {status && <p className="life-muted" aria-hidden="true">{status}</p>}
      <div className="life-form-actions">
        <button type="submit" className="life-button life-button--primary" disabled={saving}>{t('lifeOutlookSave')}</button>
      </div>
    </form>
  );
}

export default LifeOutlookForm;

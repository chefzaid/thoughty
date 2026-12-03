import { useState } from 'react';

import ConfirmModal from '../ConfirmModal/ConfirmModal';
import type { LifeScale, LifeScaleDraft } from '../../services/api';
import type { TranslationFunction } from '../../types';
import { pluralPhrase } from '../../utils/pluralPhrase';
import type { Language } from '../../utils/translations';
import LifeScaleForm from './LifeScaleForm';
import { useLifeActions, useLifeScales } from './useLife';

interface LifeScalesProps {
  readonly language: Language;
  /** Says what was done, or why it was not (a translation key). */
  readonly onReport: (outcome: string | null, done: string) => void;
  readonly theme: 'light' | 'dark';
  readonly t: TranslationFunction;
}

/**
 * The writer's scale presets (ADR 0029 › Scales and labels): shared rating scales with their words, added, edited and
 * deleted here. Editing one changes every rating that follows it; deleting one leaves them its scale and words.
 */
function LifeScales({ language, onReport, theme, t }: LifeScalesProps) {
  const scales = useLifeScales();
  const actions = useLifeActions();
  const [form, setForm] = useState<'add' | number | null>(null);
  const [pendingDelete, setPendingDelete] = useState<LifeScale | null>(null);
  const list = scales.data?.scales ?? [];
  const isFull = scales.data !== undefined && list.length >= scales.data.limit;

  const save = async (draft: LifeScaleDraft, scale?: LifeScale): Promise<string | null> => {
    const outcome = scale ? await actions.updateScale(scale.id, draft) : await actions.createScale(draft);
    if (outcome) return t(outcome);
    setForm(null);
    onReport(null, t(scale ? 'lifeScaleSaved' : 'lifeScaleAdded', { name: draft.name }));
    return null;
  };

  if (!scales.data) return null;
  return (
    <section className="life-section" aria-labelledby="life-scales-title">
      <div className="life-section-header">
        <h2 id="life-scales-title" className="life-section-title">{t('lifeScales')}</h2>
        {form === null && !isFull && (
          <button type="button" className="life-button" onClick={() => setForm('add')}>
            <span className="codicon codicon-add" aria-hidden="true" /> {t('lifeScaleAddTitle')}
          </button>
        )}
      </div>
      <p className="life-muted">{t('lifeScalesHelp')}</p>
      {isFull && <p className="life-muted">{t('lifeScaleLimit', { limit: scales.data.limit })}</p>}
      {form === 'add' && <LifeScaleForm onSubmit={(draft) => save(draft)} onCancel={() => setForm(null)} t={t} />}
      {list.length === 0 && form !== 'add' && <p className="life-empty">{t('lifeScalesEmpty')}</p>}
      <ul className="life-list">
        {list.map((scale) => (
          <li key={scale.id}>
            {form === scale.id ? <LifeScaleForm scale={scale} onSubmit={(draft) => save(draft, scale)} onCancel={() => setForm(null)} t={t} /> : (
              <div className="life-metric">
                <div className="life-card-text">
                  <p className="life-metric-name">{scale.name}</p>
                  <p className="life-muted">
                    {t('lifeScaleRange', { min: scale.minValue, max: scale.maxValue })}
                    {scale.labels.length > 0 && ` · ${scale.labels.map((label) => `${label.value} ${label.label}`).join(' · ')}`}
                  </p>
                  {scale.metricCount > 0 && <p className="life-muted">{pluralPhrase(t, 'lifeScaleUsedBy', scale.metricCount, language)}</p>}
                </div>
                <div className="life-card-actions">
                  <button type="button" className="life-icon-button" onClick={() => setForm(scale.id)} aria-label={t('lifeEditNamed', { name: scale.name })} title={t('lifeEdit')}>
                    <span className="codicon codicon-edit" aria-hidden="true" />
                  </button>
                  <button type="button" className="life-icon-button life-danger" onClick={() => setPendingDelete(scale)} aria-label={t('lifeDeleteNamed', { name: scale.name })} title={t('lifeDelete')}>
                    <span className="codicon codicon-trash" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}
          </li>
        ))}
      </ul>
      <ConfirmModal
        isOpen={pendingDelete !== null}
        onClose={() => setPendingDelete(null)}
        onConfirm={() => {
          const scale = pendingDelete;
          setPendingDelete(null);
          if (scale) void actions.deleteScale(scale.id).then((outcome) => onReport(outcome, t('lifeScaleDeleted', { name: scale.name })));
        }}
        title={t('lifeScaleDeleteTitle', { name: pendingDelete?.name ?? '' })}
        message={t('lifeScaleDeleteMessage')}
        theme={theme}
        t={t}
      />
    </section>
  );
}

export default LifeScales;

import type { RefObject } from 'react';

import type { LifeTemplateArea, LifeTemplateCatalog, SuggestedLifeSetupArea } from '../../services/api';
import type { TranslationFunction } from '../../types';
import { pluralPhrase } from '../../utils/pluralPhrase';
import type { Language } from '../../utils/translations';
import type { LifeSetupSelection } from './lifeSetupSelection';
import LifeSetupAiSuggester from './LifeSetupAiSuggester';

/** Where the setup starts: one of the templates, or the writer's own choice of areas. */
export type LifeSetupStartChoice = { template: string } | 'own' | null;

interface LifeSetupStartProps {
  readonly catalog: LifeTemplateCatalog;
  readonly choice: LifeSetupStartChoice;
  readonly selection: LifeSetupSelection;
  /** Lower-cased names of the writer's areas, to say which ones are merged into. */
  readonly owned: ReadonlySet<string>;
  readonly error: string;
  readonly titleRef: RefObject<HTMLHeadingElement | null>;
  readonly onChoose: (choice: Exclude<LifeSetupStartChoice, null>) => void;
  readonly onChooseArea: (area: LifeTemplateArea, chosen: boolean) => void;
  readonly onSuggested?: (areas: readonly SuggestedLifeSetupArea[]) => void;
  readonly onNext: () => void;
  readonly onCancel?: () => void;
  readonly language: Language;
  readonly t: TranslationFunction;
}

/** The setup's first step: a template, or the areas picked one by one, each saying whether the writer already has it. */
function LifeSetupStart({ catalog, choice, selection, owned, error, titleRef, onChoose, onChooseArea, onSuggested, onNext, onCancel, language, t }: LifeSetupStartProps) {
  const areaName = (key: string) => catalog.areas.find((area) => area.key === key);
  const errorId = 'life-setup-start-error';

  return (
    <section className="life-setup" aria-labelledby="life-setup-start-title">
      <p className="life-muted">{t('lifeSetupStep', { step: 1 })}</p>
      <h2 id="life-setup-start-title" className="life-section-title" ref={titleRef} tabIndex={-1}>{t('lifeSetupStartTitle')}</h2>
      {onSuggested && <LifeSetupAiSuggester language={language} onSuggested={onSuggested} t={t} />}
      <fieldset className="life-setup-group" aria-describedby={error ? errorId : undefined}>
        <legend className="life-setup-legend">{t('lifeSetupStartLegend')}</legend>
        <ul className="life-setup-options">
          {catalog.templates.map((template) => {
            const metricCount = template.areas.reduce((sum, area) => sum + area.metrics.length, 0);
            const logCount = template.areas.reduce((sum, area) => sum + (area.logs?.length ?? 0), 0);
            // A template of logs alone says how many logs it adds, not that it adds no metric
            const counts = [
              ...(metricCount > 0 || logCount === 0 ? [pluralPhrase(t, 'lifeMetricCount', metricCount, language)] : []),
              ...(logCount > 0 ? [pluralPhrase(t, 'lifeSetupLogCount', logCount, language)] : []),
            ].join(', ');
            const names = template.areas.map((area) => areaName(area.key)?.name ?? area.key).join(', ');
            return (
              <li key={template.key}>
                <label className="life-setup-option">
                  <input
                    type="radio"
                    name="life-setup-start"
                    checked={typeof choice === 'object' && choice?.template === template.key}
                    onChange={() => onChoose({ template: template.key })}
                  />
                  <span className="life-setup-icon" aria-hidden="true">{template.icon}</span>
                  <span className="life-setup-option-text">
                    <span className="life-setup-option-name">{template.name}</span>
                    <span className="life-muted">{template.description}</span>
                    <span className="life-muted">{names} · {counts}</span>
                  </span>
                </label>
              </li>
            );
          })}
          <li>
            <label className="life-setup-option">
              <input type="radio" name="life-setup-start" checked={choice === 'own'} onChange={() => onChoose('own')} />
              <span className="life-setup-icon" aria-hidden="true">✍️</span>
              <span className="life-setup-option-text">
                <span className="life-setup-option-name">{t('lifeSetupOwnChoice')}</span>
                <span className="life-muted">{t('lifeSetupOwnChoiceHelp')}</span>
              </span>
            </label>
          </li>
        </ul>
      </fieldset>

      {choice === 'own' && (
        <fieldset className="life-setup-group">
          <legend className="life-setup-legend">{t('lifeSetupAreasLegend')}</legend>
          <ul className="life-setup-options life-setup-options--grid">
            {catalog.areas.map((area) => (
              <li key={area.key}>
                <label className="life-setup-option">
                  <input type="checkbox" checked={selection.metrics[area.key] !== undefined} onChange={(event) => onChooseArea(area, event.target.checked)} />
                  <span className="life-setup-icon" aria-hidden="true">{area.icon}</span>
                  <span className="life-setup-option-text">
                    <span className="life-setup-option-name">{area.name}</span>
                    <span className="life-muted">{area.description} · {[
                      ...(area.metrics.length > 0 || area.logs.length === 0 ? [pluralPhrase(t, 'lifeMetricCount', area.metrics.length, language)] : []),
                      ...(area.logs.length > 0 ? [pluralPhrase(t, 'lifeSetupLogCount', area.logs.length, language)] : []),
                    ].join(', ')}</span>
                    {owned.has(area.name.toLowerCase()) && <span className="life-muted">{t('lifeSetupAreaOwned')}</span>}
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </fieldset>
      )}

      {error && <p id={errorId} className="life-error" role="alert">{error}</p>}
      <div className="life-form-actions">
        <button type="button" className="life-button life-button--primary" onClick={onNext}>{t('lifeSetupNext')}</button>
        {onCancel && <button type="button" className="life-button" onClick={onCancel}>{t('cancel')}</button>}
      </div>
    </section>
  );
}

export default LifeSetupStart;

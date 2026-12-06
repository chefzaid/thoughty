import type { RefObject } from 'react';

import type { LifeTemplateArea, LifeTemplateCatalog, LifeTemplateNewMetric } from '../../services/api';
import type { TranslationFunction } from '../../types';
import { pluralPhrase } from '../../utils/pluralPhrase';
import type { Language } from '../../utils/translations';
import { lifeMetricSummary } from './lifeMetricSummary';
import { chosenAreas, countSelection, type LifeSetupSelection } from './lifeSetupSelection';
import LifeSetupOwnMetric from './LifeSetupOwnMetric';
import './LifeFormulas.css';

interface LifeSetupMetricsProps {
  readonly catalog: LifeTemplateCatalog;
  readonly selection: LifeSetupSelection;
  readonly owned: ReadonlySet<string>;
  readonly saving: boolean;
  readonly error: string;
  readonly titleRef: RefObject<HTMLHeadingElement | null>;
  readonly onChooseMetric: (area: LifeTemplateArea, metricKey: string, chosen: boolean) => void;
  readonly onChooseLog: (area: LifeTemplateArea, logKey: string, chosen: boolean) => void;
  readonly onAddOwn: (area: LifeTemplateArea, metric: LifeTemplateNewMetric) => string | null;
  readonly onRemoveOwn: (area: LifeTemplateArea, name: string) => void;
  readonly onBack: () => void;
  readonly onApply: () => void;
  readonly language: Language;
  readonly t: TranslationFunction;
}

/** A metric the writer adds, as its summary reads: a 1 to 5 rating or a number, higher being better. */
const ownShape = (metric: LifeTemplateNewMetric) => ({
  type: metric.type, frequency: metric.frequency, direction: 'higher' as const,
  minValue: metric.type === 'rating' ? 1 : null, maxValue: metric.type === 'rating' ? 5 : null, unit: null, labels: [],
});

/** The setup's second step: the metrics and logs of each chosen area, ticked or not, and metrics of the writer's own. */
function LifeSetupMetrics({
  catalog, selection, owned, saving, error, titleRef, onChooseMetric, onChooseLog, onAddOwn, onRemoveOwn, onBack, onApply, language, t,
}: LifeSetupMetricsProps) {
  const count = countSelection(selection);
  const subAreaName = (area: LifeTemplateArea, key: string | null) => area.subAreas.find((subArea) => subArea.key === key)?.name;

  return (
    <section className="life-setup" aria-labelledby="life-setup-metrics-title" aria-busy={saving}>
      <p className="life-muted">{t('lifeSetupStep', { step: 2 })}</p>
      <h2 id="life-setup-metrics-title" className="life-section-title" ref={titleRef} tabIndex={-1}>{t('lifeSetupMetricsTitle')}</h2>
      <p className="life-muted">{t('lifeSetupMetricsIntro')}</p>

      {chosenAreas(catalog, selection).map((area) => {
        const chosen = new Set(selection.metrics[area.key] ?? []);
        const chosenLogs = new Set(selection.logs[area.key] ?? []);
        const added = selection.added[area.key] ?? [];
        return (
          <fieldset key={area.key} className="life-setup-group life-setup-area" disabled={saving}>
            <legend className="life-setup-legend">
              <span aria-hidden="true">{area.icon}</span> {area.name}
            </legend>
            {owned.has(area.name.toLowerCase()) && <p className="life-muted">{t('lifeSetupAreaOwned')}</p>}
            <ul className="life-setup-options life-setup-options--grid">
              {area.metrics.map((metric) => (
                <li key={metric.key}>
                  <label className="life-setup-option">
                    <input type="checkbox" checked={chosen.has(metric.key)} onChange={(event) => onChooseMetric(area, metric.key, event.target.checked)} />
                    <span className="life-setup-option-text">
                      <span className="life-setup-option-name">{metric.name}</span>
                      <span className="life-muted">{[subAreaName(area, metric.subArea), lifeMetricSummary(metric, language, t)].filter(Boolean).join(' · ')}</span>
                      {metric.formula && <span className="life-muted life-formula-text">{t('lifeFormulaShown', { formula: metric.formula })}</span>}
                    </span>
                  </label>
                </li>
              ))}
              {added.map((metric) => (
                <li key={metric.name}>
                  <label className="life-setup-option">
                    <input type="checkbox" checked onChange={() => onRemoveOwn(area, metric.name)} />
                    <span className="life-setup-option-text">
                      <span className="life-setup-option-name">{metric.name} <span className="life-setup-badge">{t('lifeSetupOwnBadge')}</span></span>
                      <span className="life-muted">{lifeMetricSummary(ownShape(metric), language, t)}</span>
                    </span>
                  </label>
                </li>
              ))}
            </ul>
            {chosen.size + added.length + chosenLogs.size === 0 && <p className="life-muted">{t('lifeSetupNoMetrics')}</p>}
            {area.logs.length > 0 && (
              <ul className="life-setup-options life-setup-options--grid" aria-label={t('lifeLogs')}>
                {area.logs.map((log) => (
                  <li key={log.key}>
                    <label className="life-setup-option">
                      <input type="checkbox" checked={chosenLogs.has(log.key)} onChange={(event) => onChooseLog(area, log.key, event.target.checked)} />
                      <span className="life-setup-option-text">
                        <span className="life-setup-option-name"><span aria-hidden="true">{log.icon}</span> {log.name} <span className="life-setup-badge">{t('lifeSetupLogBadge')}</span></span>
                        <span className="life-muted">{log.fields.map((field) => field.name).join(' · ')}</span>
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            )}
            <LifeSetupOwnMetric area={area} onAdd={(metric) => onAddOwn(area, metric)} t={t} />
          </fieldset>
        );
      })}

      <p className="life-muted" aria-live="polite">
        {t('lifeSetupChosen', {
          areas: pluralPhrase(t, 'lifeSetupAreaCount', count.areas, language),
          metrics: pluralPhrase(t, 'lifeMetricCount', count.metrics, language),
        })}
        {count.logs > 0 && ` ${t('lifeSetupChosenLogs', { logs: pluralPhrase(t, 'lifeSetupLogCount', count.logs, language) })}`}
      </p>
      {error && <p className="life-error" role="alert">{error}</p>}
      <div className="life-form-actions">
        <button type="button" className="life-button life-button--primary" onClick={onApply} disabled={saving}>
          {saving ? t('lifeSetupApplying') : t('lifeSetupApply')}
        </button>
        <button type="button" className="life-button" onClick={onBack} disabled={saving}>{t('lifeSetupBack')}</button>
      </div>
    </section>
  );
}

export default LifeSetupMetrics;

import { useEffect, useMemo, useRef, useState } from 'react';

import type { LifeTemplateApplied, LifeTemplateArea, LifeTemplateNewMetric, SuggestedLifeSetupArea } from '../../services/api';
import type { TranslationFunction } from '../../types';
import type { Language } from '../../utils/translations';
import {
  addOwnMetric,
  applicationOf,
  chooseArea,
  chooseLog,
  chooseMetric,
  EMPTY_LIFE_SETUP,
  removeOwnMetric,
  selectionOfSuggestion,
  selectionOfTemplate,
  type LifeSetupSelection,
} from './lifeSetupSelection';
import LifeSetupMetrics from './LifeSetupMetrics';
import LifeSetupStart, { type LifeSetupStartChoice } from './LifeSetupStart';
import { useLifeTemplateActions, useLifeTemplates } from './useLife';
import './LifeSetup.css';

interface LifeSetupProps {
  readonly language: Language;
  /** The names of the writer's areas, archived ones included: a template merges into those. */
  readonly ownedAreaNames: readonly string[];
  readonly onApplied: (applied: LifeTemplateApplied) => void;
  readonly onCancel?: () => void;
  readonly t: TranslationFunction;
}

/**
 * Setting up Life tracking from the templates (ADR 0029 › Templates), in two steps: where to start (a template, or the
 * areas picked one by one), then the metrics of each area, untick some or add the writer's own. Applying merges by
 * name with what the writer has.
 */
function LifeSetup({ language, ownedAreaNames, onApplied, onCancel, t }: LifeSetupProps) {
  const templates = useLifeTemplates(language);
  const actions = useLifeTemplateActions();
  const [step, setStep] = useState<'start' | 'metrics'>('start');
  const [choice, setChoice] = useState<LifeSetupStartChoice>(null);
  const [selection, setSelection] = useState<LifeSetupSelection>(EMPTY_LIFE_SETUP);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState('');
  const startRef = useRef<HTMLHeadingElement>(null);
  const metricsRef = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  const owned = useMemo(() => new Set(ownedAreaNames.map((name) => name.toLowerCase())), [ownedAreaNames]);

  // Each step's title takes the focus when the writer moves to it, not when the setup first shows
  useEffect(() => {
    if (!moved.current) return;
    (step === 'start' ? startRef : metricsRef).current?.focus();
  }, [step]);

  if (templates.isPending) return <p className="life-muted" role="status">{t('lifeLoading')}</p>;
  if (templates.isError) {
    return (
      <div className="life-error" role="alert">
        <p>{t('lifeLoadFailed')}</p>
        <button type="button" className="life-button" onClick={() => void templates.refetch()}>{t('lifeRetry')}</button>
      </div>
    );
  }
  const catalog = templates.data;

  const go = (next: 'start' | 'metrics') => {
    moved.current = true;
    setError('');
    setStep(next);
  };

  const choose = (next: Exclude<LifeSetupStartChoice, null>) => {
    setChoice(next);
    setError('');
    const template = next === 'own' ? undefined : catalog.templates.find((item) => item.key === next.template);
    setSelection(template ? selectionOfTemplate(template) : EMPTY_LIFE_SETUP);
  };

  const applySuggestion = (areas: readonly SuggestedLifeSetupArea[]) => {
    const suggestedSelection = selectionOfSuggestion(catalog, areas);
    if (Object.keys(suggestedSelection.metrics).length === 0) {
      setError(t('lifeSetupAiFailed'));
      return;
    }
    setChoice('own');
    setSelection(suggestedSelection);
    setStatus(t('lifeSetupAiReady'));
    go('metrics');
  };

  const next = () => {
    if (choice === null) setError(t('lifeSetupChooseStart'));
    else if (Object.keys(selection.metrics).length === 0) setError(t('lifeSetupChooseArea'));
    else go('metrics');
  };

  const addOwn = (area: LifeTemplateArea, metric: LifeTemplateNewMetric): string | null => {
    const outcome = addOwnMetric(selection, area, metric);
    if (typeof outcome === 'string') return outcome;
    setSelection(outcome);
    setStatus(t('lifeSetupOwnMetricAdded', { name: metric.name.trim(), area: area.name }));
    return null;
  };

  const removeOwn = (area: LifeTemplateArea, name: string) => {
    setSelection(removeOwnMetric(selection, area.key, name));
    setStatus(t('lifeSetupOwnMetricRemoved', { name, area: area.name }));
  };

  const apply = async () => {
    setSaving(true);
    setError('');
    const result = await actions.apply(applicationOf(catalog, selection, language));
    setSaving(false);
    if (result.data) onApplied(result.data);
    else setError(t(result.error ?? 'lifeSetupFailed'));
  };

  return (
    <>
      <p className="sr-only" role="status" aria-live="polite">{status}</p>
      {step === 'start' ? (
        <LifeSetupStart
          catalog={catalog}
          choice={choice}
          selection={selection}
          owned={owned}
          error={error}
          titleRef={startRef}
          onChoose={choose}
          onChooseArea={(area, chosen) => setSelection(chooseArea(selection, area, chosen))}
          onSuggested={applySuggestion}
          onNext={next}
          onCancel={onCancel}
          language={language}
          t={t}
        />
      ) : (
        <LifeSetupMetrics
          catalog={catalog}
          selection={selection}
          owned={owned}
          saving={saving}
          error={error}
          titleRef={metricsRef}
          onChooseMetric={(area, key, chosen) => setSelection(chooseMetric(selection, area, key, chosen))}
          onChooseLog={(area, key, chosen) => setSelection(chooseLog(selection, area, key, chosen))}
          onAddOwn={addOwn}
          onRemoveOwn={removeOwn}
          onBack={() => go('start')}
          onApply={() => void apply()}
          language={language}
          t={t}
        />
      )}
    </>
  );
}

export default LifeSetup;

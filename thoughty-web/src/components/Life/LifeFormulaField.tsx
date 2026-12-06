import { useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';

import type { LifeMetric, LifeValue } from '../../services/api';
import type { TranslationFunction } from '../../types';
import { writersToday } from '../../utils/entryDate';
import type { Language } from '../../utils/translations';
import { lifeCellText, lifeWords } from './lifeCells';
import { FORMULA_FUNCTION_NAMES, FORMULA_MAX_LENGTH } from './lifeFormula';
import { readFormula } from './lifeFormulaCheck';
import { evaluateFormula, seriesOf } from './lifeFormulaEval';
import { stateSpansOf, statesOf } from './lifeStateSpans';
import { useLifeEraList } from '../LifeEras/useLifeEras';
import { formulaSuggestions, type FormulaSuggestion } from './lifeFormulaSuggest';
import { periodOfDay } from './lifeSequence';
import { lifePeriodText } from './lifeStatsFormat';
import { lifeNumberFormat } from './lifeValues';
import { useLifeValuesOf } from './useLife';
import './LifeFormulas.css';

/** How many of the latest periods the preview shows. */
const PREVIEW_PERIODS = 4;

interface LifeFormulaFieldProps {
  readonly id: string;
  readonly value: string;
  readonly onChange: (value: string) => void;
  /** The area's metrics, which the formula reads by name. */
  readonly metrics: readonly LifeMetric[];
  /** The metric being edited; null for a new one. */
  readonly self: number | null;
  readonly frequency: LifeMetric['frequency'];
  readonly unit: string;
  /** The area's values, its formulas' among them, for the preview. */
  readonly values?: ReadonlyMap<string, LifeValue>;
  /** The form was sent with a formula to fix: the problem is marked on the field. */
  readonly invalid: boolean;
  readonly register: (element: HTMLInputElement | null) => void;
  readonly language: Language;
  readonly t: TranslationFunction;
}

/** The icon of each kind of suggestion. */
const SUGGESTION_ICONS = { metric: 'graph-line', function: 'symbol-method', state: 'symbol-string' } as const;

/**
 * A formula metric's formula (ADR 0031): typed with the area's metrics by name in brackets, `[` listing them and a word
 * listing the functions it starts and `"` the states of the writer's eras (arrow keys, Enter or Tab to take one,
 * Escape to close), checked as it is typed with what is wrong and where, and previewed on the latest periods worked out
 * from the area's values.
 */
function LifeFormulaField({ id, value, onChange, metrics, self, frequency, unit, values, invalid, register, language, t }: LifeFormulaFieldProps) {
  const input = useRef<HTMLInputElement | null>(null);
  /** Where the caret goes once a suggestion taken is in the field. */
  const placeCaret = useRef<number | null>(null);
  const [caret, setCaret] = useState<number | null>(null);
  const [active, setActive] = useState(0);
  const [closed, setClosed] = useState(false);
  const listId = `${id}-formula-list`;
  const problemId = `${id}-formula-problem`;
  const read = useMemo(() => (value.trim() ? readFormula(value, metrics, self, frequency) : null), [frequency, metrics, self, value]);
  const { eras } = useLifeEraList();
  const states = useMemo(() => statesOf(stateSpansOf(eras)), [eras]);
  const suggestions = caret === null || closed ? null : formulaSuggestions(value, caret, metrics, self, states);
  const open = (suggestions?.items.length ?? 0) > 0;
  const shown = Math.min(active, (suggestions?.items.length ?? 1) - 1);

  useLayoutEffect(() => {
    if (placeCaret.current === null) return;
    input.current?.setSelectionRange(placeCaret.current, placeCaret.current);
    placeCaret.current = null;
  }, [value]);

  // The values of the areas it reads, another area's included, read as their pages read them
  const areaIds = useMemo(() => (read && 'formula' in read ? [...new Set(read.formula.inputs.map((input) => input.areaId))] : []), [read]);
  const elsewhere = useLifeValuesOf(areaIds);
  const preview = useMemo(() => {
    if (!read || 'problem' in read || !values) return null;
    const known = [...elsewhere.values(), ...values.values()];
    const today = writersToday();
    const own = evaluateFormula(read.formula.node, frequency, seriesOf(metrics, known), periodOfDay(frequency, today), { spans: stateSpansOf(eras), today });
    return [...own].sort(([left], [right]) => right.localeCompare(left)).slice(0, PREVIEW_PERIODS);
  }, [eras, frequency, metrics, read, elsewhere, values]);

  const choose = (suggestion: FormulaSuggestion) => {
    if (!suggestions) return;
    const next = value.slice(0, suggestions.from) + suggestion.insert + value.slice(suggestions.to);
    const at = suggestions.from + suggestion.insert.length;
    placeCaret.current = at;
    onChange(next);
    setCaret(at);
    setActive(0);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (!open || !suggestions) return;
    const count = suggestions.items.length;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      setActive((shown + (event.key === 'ArrowDown' ? 1 : count - 1)) % count);
    } else if (event.key === 'Enter' || event.key === 'Tab') {
      event.preventDefault();
      choose(suggestions.items[shown]!);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      setClosed(true);
    }
  };

  const problem = read && 'problem' in read ? read.problem : null;
  const format = lifeNumberFormat(language);
  const words = lifeWords(t);
  const shape = { type: 'formula', unit, labels: [] } as unknown as LifeMetric;
  let problemText: string | null = null;
  if (problem) problemText = [t(problem.key, problem.params), problem.at === null ? '' : t('lifeFormulaAt', { at: problem.at + 1 })].filter(Boolean).join(' ');
  else if (invalid && !value.trim()) problemText = t('lifeFormulaEmpty');

  return (
    <fieldset className="life-labels life-formula">
      <legend>{t('lifeFormula')}</legend>
      <p id={`${id}-formula-help`} className="life-muted">{t('lifeFormulaHelp')}</p>
      <div className="life-formula-combo">
        <input
          ref={(element) => {
            input.current = element;
            register(element);
          }}
          id={`${id}-formula`}
          className="life-input life-formula-input"
          role="combobox"
          aria-label={t('lifeFormula')}
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open ? `${listId}-${shown}` : undefined}
          aria-describedby={[problemText ? problemId : null, `${id}-formula-help`].filter(Boolean).join(' ')}
          aria-invalid={problemText && (invalid || problem) ? true : undefined}
          autoComplete="off"
          spellCheck={false}
          maxLength={FORMULA_MAX_LENGTH * 2}
          value={value}
          placeholder={t('lifeFormulaPlaceholder')}
          onChange={(event) => {
            onChange(event.target.value);
            setCaret(event.target.selectionStart);
            setClosed(false);
            setActive(0);
          }}
          onSelect={(event) => setCaret(event.currentTarget.selectionStart)}
          onBlur={() => setCaret(null)}
          onKeyDown={onKeyDown}
        />
        <ul id={listId} role="listbox" className="life-formula-list" aria-label={t('lifeFormulaSuggestions')} hidden={!open}>
          {open && suggestions?.items.map((item, index) => (
            <li
              key={item.key}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={index === shown}
              className={index === shown ? 'is-active' : undefined}
              onMouseDown={(event) => {
                event.preventDefault();
                choose(item);
              }}
            >
              <span className={`codicon codicon-${SUGGESTION_ICONS[item.kind]}`} aria-hidden="true" />
              <span>{item.label}</span>
              {item.kind === 'function' && item.name && <span className="life-muted">{t(`lifeFormulaFunction_${item.name}`)}</span>}
            </li>
          ))}
        </ul>
      </div>
      <p id={problemId} className={problemText ? 'life-error' : 'sr-only'} aria-live="polite">{problemText}</p>
      {read && 'formula' in read && (
        <div className="life-formula-preview">
          <p className="life-muted">{t('lifeFormulaPreview')}</p>
          {preview && preview.length > 0 ? (
            <ul className="life-formula-preview-list privacy-text">
              {preview.map(([period, result]) => (
                <li key={period}>
                  {t('lifeFormulaPreviewItem', {
                    period: lifePeriodText(frequency, period, language, t),
                    value: [lifeCellText(shape, { value: result, text: null, notApplicable: false }, words, format), unit].filter(Boolean).join(' '),
                  })}
                </li>
              ))}
            </ul>
          ) : <p className="life-muted">{t('lifeFormulaPreviewEmpty')}</p>}
        </div>
      )}
      <details className="life-formula-functions">
        <summary>{t('lifeFormulaFunctions')}</summary>
        <dl>
          {FORMULA_FUNCTION_NAMES.map((name) => (
            <div key={name}>
              <dt><code>{t(`lifeFormulaSyntax_${name}`)}</code></dt>
              <dd>{t(`lifeFormulaFunction_${name}`)}</dd>
            </div>
          ))}
        </dl>
        <p className="life-muted">{t('lifeFormulaRules')}</p>
      </details>
    </fieldset>
  );
}

export default LifeFormulaField;

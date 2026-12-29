import type { LifeLogField, LifeLogFieldDraft } from '../../services/api';
import { choiceOptions, scaleValues, type OptionField } from './lifeMetricDraft';
import { lifeCurrency } from '../../utils/lifeCurrency';

export const LOG_NAME_MAX_LENGTH = 80;
export const LOG_ICON_MAX_LENGTH = 16;
export const LOG_ITEM_TITLE_MAX_LENGTH = 200;
const UNIT_MAX_LENGTH = 20;

/** A log field's form, as typed: numbers stay text until saved. */
export interface LogFieldFields {
  name: string;
  type: LifeLogField['type'];
  /** A rating's scale. */
  scaleMin: string;
  scaleMax: string;
  /** A number's or an amount's range. */
  minValue: string;
  maxValue: string;
  /** A number's unit, or an amount's currency. */
  unit: string;
  /** A duration's unit of time (`minutes`, `hours`, `days`, `weeks`, `months`, `years`). */
  durationUnit: string;
  options: OptionField[];
}

/** The field the writer must fix, with the translation key of why. */
export interface LogFieldProblem {
  readonly field: 'name' | 'scale' | 'range' | 'options';
  readonly key: string;
}


const text = (value: number | null) => (value === null ? '' : String(value));

/** The form of a field being edited, or of a new text field. */
export function logFieldFields(field: LifeLogField | undefined, language: string): LogFieldFields {
  const rating = field?.type === 'rating';
  return {
    name: field?.name ?? '',
    type: field?.type ?? 'text',
    scaleMin: rating ? text(field.minValue) : '1',
    scaleMax: rating ? text(field.maxValue) : '5',
    minValue: rating ? '' : text(field?.minValue ?? null),
    maxValue: rating ? '' : text(field?.maxValue ?? null),
    unit: field?.type === 'duration' ? '' : (field?.unit ?? (field ? '' : lifeCurrency(language))),
    durationUnit: field?.type === 'duration' && field.unit ? field.unit : 'hours',
    options: field?.type === 'choice'
      ? field.labels.map((option) => ({ key: option.value, label: option.label }))
      : [{ key: null, label: '' }, { key: null, label: '' }],
  };
}

const numberOf = (typed: string): number | null => {
  const trimmed = typed.trim().replace(',', '.');
  return trimmed === '' ? null : Number(trimmed);
};

/**
 * The first field the writer must fix, or the definition the API takes: a rating's whole scale, a number's or an
 * amount's range (and unit or currency), a choice's options keeping their keys (`known`, the keys the field has had).
 * A text, yes or no, a day or a link has nothing else to set.
 */
export function logFieldDraft(fields: LogFieldFields, known: readonly number[] = []): { problem: LogFieldProblem } | { draft: LifeLogFieldDraft } {
  const name = fields.name.trim();
  if (!name) return { problem: { field: 'name', key: 'lifeLogFieldNameRequired' } };
  const base = { name, type: fields.type };
  switch (fields.type) {
    case 'rating': {
      const values = scaleValues(fields);
      if (values.length === 0) return { problem: { field: 'scale', key: 'lifeMetricScaleInvalid' } };
      return { draft: { ...base, minValue: values[0]!, maxValue: values.at(-1)!, unit: null, labels: [] } };
    }
    case 'number':
    case 'money': {
      const [minValue, maxValue] = [numberOf(fields.minValue), numberOf(fields.maxValue)];
      if (Number.isNaN(minValue) || Number.isNaN(maxValue) || (minValue !== null && maxValue !== null && minValue > maxValue)) {
        return { problem: { field: 'range', key: 'lifeMetricRangeInvalid' } };
      }
      return { draft: { ...base, minValue, maxValue, unit: fields.unit.trim().slice(0, UNIT_MAX_LENGTH) || null, labels: [] } };
    }
    case 'duration': {
      const [minValue, maxValue] = [numberOf(fields.minValue), numberOf(fields.maxValue)];
      if (
        Number.isNaN(minValue)
        || Number.isNaN(maxValue)
        || (minValue !== null && minValue < 0)
        || (maxValue !== null && maxValue < 0)
        || (minValue !== null && maxValue !== null && minValue > maxValue)
      ) {
        return { problem: { field: 'range', key: 'lifeMetricRangeInvalid' } };
      }
      return { draft: { ...base, minValue: minValue ?? 0, maxValue, unit: fields.durationUnit || 'hours', labels: [] } };
    }
    case 'choice': {
      const labels = choiceOptions(fields.options, known);
      return labels ? { draft: { ...base, minValue: null, maxValue: null, unit: null, labels } } : { problem: { field: 'options', key: 'lifeMetricOptionsInvalid' } };
    }
    default:
      return { draft: { ...base, minValue: null, maxValue: null, unit: null, labels: [] } };
  }
}

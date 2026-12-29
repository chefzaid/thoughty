import { BadRequestException } from '@nestjs/common';
import { apiError } from '@/common/errors';
import type { LifeLogField, LifeMetricLabel } from '@/database/entities';
import type { CreateLifeLogFieldDto, LifeLogFieldApiType, LifeLogItemValueInputDto, UpdateLifeLogFieldDto } from './dto';
import { assertLifeDates } from './life-dates';
import { numberOf, resolveDefinition, valueFits } from './life-metric-definition';

/** What decides how a field's values are read: its type and range, with a unit (an amount's currency) and words. */
export interface LifeLogFieldDefinition {
  type: LifeLogFieldApiType;
  minValue: number | null;
  maxValue: number | null;
  unit: string | null;
  labels: LifeMetricLabel[];
}

type FieldChanges = CreateLifeLogFieldDto | UpdateLifeLogFieldDto;

/** The typed columns of one item's value for one field: exactly one is set. */
export interface StoredLogValue {
  numberValue: string | null;
  choiceValue: number | null;
  textValue: string | null;
  dateValue: string | null;
}

/** The definition a field has now. */
export function fieldDefinitionOf(field: Pick<LifeLogField, 'type' | 'minValue' | 'maxValue' | 'unit' | 'labels'>): LifeLogFieldDefinition {
  return {
    type: field.type as LifeLogFieldApiType,
    minValue: numberOf(field.minValue),
    maxValue: numberOf(field.maxValue),
    unit: field.unit,
    labels: field.labels ?? [],
  };
}

/**
 * The definition a new field gets, or an existing one (`current`) after `changes`, checked as a metric's is (`400
 * LIFE_METRIC_SCALE_INVALID`): a rating, a number, yes or no, a choice and a text follow the metric rules; an amount of
 * money is a number whose unit is its currency; a day and a link take no range, unit or words.
 */
export function resolveFieldDefinition(current: LifeLogFieldDefinition | null, changes: FieldChanges): LifeLogFieldDefinition {
  const type = changes.type ?? current?.type ?? 'text';
  if (type === 'date' || type === 'link') {
    const given = [changes.minValue, changes.maxValue, changes.unit].some((value) => value !== undefined && value !== null);
    if (given || (changes.labels?.length ?? 0) > 0) {
      throw apiError(BadRequestException, 'LIFE_METRIC_SCALE_INVALID', 'A day or a link takes no range, unit or words');
    }
    return { type, minValue: null, maxValue: null, unit: null, labels: [] };
  }
  const metricType = type === 'money' ? 'number' : type;
  const base = current && current.type === type ? { ...current, type: metricType } : null;
  return { ...resolveDefinition(base, { ...changes, type: metricType }), type };
}

/** Whether the field keeps its values in `number_value`: a rating, a number, a duration, yes or no, frequency, trend, or an amount. */
const holdsNumbers = (type: LifeLogFieldApiType): boolean => ['rating', 'number', 'duration', 'boolean', 'frequency', 'trend', 'money'].includes(type);

const invalid = (message?: string) => apiError(BadRequestException, 'LIFE_LOG_VALUE_INVALID', message);

/** Whether a text is a web link: `http` or `https`, with a host. */
function isWebLink(text: string): boolean {
  try {
    const url = new URL(text);
    return (url.protocol === 'http:' || url.protocol === 'https:') && url.hostname.length > 0;
  } catch {
    return false;
  }
}

/**
 * The columns an item's value for `field` is stored in, or null when the value sent holds nothing (the field is then
 * left empty). A value of the wrong kind for the field, one outside its range or options, a link that is not `http` or
 * `https`, or a day outside 1900 to 2100 is `400 LIFE_LOG_VALUE_INVALID`.
 */
export function storedLogValue(definition: LifeLogFieldDefinition, input: LifeLogItemValueInputDto): StoredLogValue | null {
  const value = input.value ?? null;
  const text = input.text ?? null;
  const date = input.date ?? null;
  const given = [value, text, date].filter((part) => part !== null).length;
  if (given === 0) return null;
  if (given > 1) throw invalid('A field holds one value');
  const empty: StoredLogValue = { numberValue: null, choiceValue: null, textValue: null, dateValue: null };
  switch (definition.type) {
    case 'text':
      if (text === null) throw invalid();
      return { ...empty, textValue: text };
    case 'link':
      if (text === null || !isWebLink(text)) throw invalid('A link starts with http:// or https://');
      return { ...empty, textValue: text };
    case 'date':
      if (date === null) throw invalid();
      try {
        assertLifeDates({ startsOn: date, endsOn: null });
      } catch {
        throw invalid('A day falls between 1900 and 2100');
      }
      return { ...empty, dateValue: date };
    default: {
      const metricType = definition.type === 'money' ? 'number' : definition.type;
      if (value === null || !valueFits({ ...definition, type: metricType }, value)) throw invalid();
      return holdsNumbers(definition.type) ? { ...empty, numberValue: String(value) } : { ...empty, choiceValue: value };
    }
  }
}
